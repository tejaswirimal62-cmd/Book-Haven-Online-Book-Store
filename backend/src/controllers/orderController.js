import Order from "../models/Order.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  createOrder,
  initiatePayment,
  finalizePaid,
  submitBankReference,
  bankDetails,
} from "../services/orderService.js";
import { notifyTrackingUpdate } from "../services/notify.js";
import { PAYMENT_METHODS } from "../models/Order.js";

const publicOrder = (o) => ({
  orderNumber: o.orderNumber,
  items: o.items,
  shipping: o.shipping,
  subtotal: o.subtotal,
  deliveryFee: o.deliveryFee,
  total: o.total,
  paymentMethod: o.payment.method,
  paymentStatus: o.payment.status,
  bankReference: o.payment.bankReference,
  failureReason: o.payment.failureReason,
  paidAt: o.payment.paidAt,
  orderStatus: o.orderStatus,
  estimatedDeliveryAt: o.estimatedDeliveryAt,
  trackingLocation: o.trackingLocation,
  trackingNote: o.trackingNote,
  trackingUpdatedAt: o.trackingUpdatedAt,
  createdAt: o.createdAt,
});

async function ownedOrder(req) {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw new AppError("Order not found.", 404);
  if (order.user.toString() !== req.user._id.toString() && req.user.role !== "admin")
    throw new AppError("Order not found.", 404);
  return order;
}

export const create = asyncHandler(async (req, res) => {
  const { items, shipping, paymentMethod } = req.body || {};
  try {
    const { order, payment } = await createOrder({ user: req.user, items, shipping, paymentMethod });
    res.status(201).json({ order: publicOrder(order), payment });
  } catch (err) {
    if (err.orderNumber) err.message += ` Your order ${err.orderNumber} was saved – you can retry from "My Orders".`;
    throw err;
  }
});

export const mine = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  res.json(orders.map(publicOrder));
});

export const getOne = asyncHandler(async (req, res) => {
  res.json(publicOrder(await ownedOrder(req)));
});

/** Retry a failed/unpaid gateway payment, optionally with a different method. */
export const pay = asyncHandler(async (req, res) => {
  const order = await ownedOrder(req);
  if (order.orderStatus === "cancelled") throw new AppError("A cancelled order cannot be paid.");
  if (!["pending", "failed"].includes(order.payment.status))
    throw new AppError("This order does not need a new payment.");
  const method = req.body?.paymentMethod || order.payment.method;
  if (!PAYMENT_METHODS.includes(method)) throw new AppError("Please choose a payment method.");
  order.payment.method = method;
  const payment = await initiatePayment(order, req.user);
  res.json({ order: publicOrder(order), payment });
});

export const bankReference = asyncHandler(async (req, res) => {
  const order = await ownedOrder(req);
  if (order.orderStatus === "cancelled") throw new AppError("A cancelled order cannot receive a bank reference.");
  if (order.payment.method !== "bank_transfer" || order.payment.status === "paid")
    throw new AppError("A bank reference can't be added to this order.");
  await submitBankReference(order, req.body?.reference);
  res.json({ order: publicOrder(order), details: bankDetails() });
});

/* ───────────── admin ───────────── */

export const adminList = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.paymentStatus) filter["payment.status"] = String(req.query.paymentStatus);
  res.json(await Order.find(filter).populate("user", "name email").sort({ createdAt: -1 }).limit(200));
});

export const adminVerifyBank = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw new AppError("Order not found.", 404);
  if (order.orderStatus === "cancelled") throw new AppError("A cancelled order cannot be marked paid.");
  if (order.payment.method !== "bank_transfer") throw new AppError("Only bank-transfer orders are verified manually.");
  const { order: updated } = await finalizePaid(order, { bankReference: order.payment.bankReference });
  res.json(publicOrder(updated));
});

export const adminVerifyCod = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw new AppError("Order not found.", 404);
  if (order.payment.method !== "cash_on_delivery")
    throw new AppError("Only cash-on-delivery orders can be verified here.");
  if (order.payment.status === "paid") return res.json(publicOrder(order));
  if (order.orderStatus === "cancelled") throw new AppError("A cancelled order cannot be marked paid.");
  const { order: updated } = await finalizePaid(order, { orderStatus: "delivered" });
  res.json(publicOrder(updated));
});

export const adminSetStatus = asyncHandler(async (req, res) => {
  const status = String(req.body?.orderStatus || "");
  if (!["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status))
    throw new AppError("Invalid order status.");
  const order = await Order.findOneAndUpdate(
    { orderNumber: req.params.orderNumber },
    { $set: { orderStatus: status, preparingAt: status === "confirmed" ? new Date() : null } },
    { new: true }
  );
  if (!order) throw new AppError("Order not found.", 404);
  res.json(publicOrder(order));
});

export const adminUpdateTracking = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const updates = {};

  if (body.orderStatus !== undefined) {
    const status = String(body.orderStatus);
    if (!["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status)) {
      throw new AppError("Invalid order status.");
    }
    updates.orderStatus = status;
    updates.preparingAt = status === "confirmed" ? new Date() : null;
  }

  if (body.estimatedDeliveryAt !== undefined) {
    if (!body.estimatedDeliveryAt) {
      updates.estimatedDeliveryAt = null;
    } else {
      const date = new Date(body.estimatedDeliveryAt);
      if (Number.isNaN(date.getTime())) throw new AppError("Please enter a valid estimated delivery date.");
      updates.estimatedDeliveryAt = date;
    }
  }

  for (const [field, maxLength] of [["trackingLocation", 120], ["trackingNote", 300]]) {
    if (body[field] !== undefined) {
      const value = String(body[field] || "").trim();
      if (value.length > maxLength) throw new AppError(`${field} must be ${maxLength} characters or fewer.`);
      updates[field] = value;
    }
  }

  if (Object.keys(updates).length === 0) throw new AppError("No tracking details were provided.");
  updates.trackingUpdatedAt = new Date();

  const order = await Order.findOneAndUpdate(
    { orderNumber: req.params.orderNumber },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!order) throw new AppError("Order not found.", 404);
  notifyTrackingUpdate(order).catch((err) => console.error("[notify] unexpected tracking error:", err));
  res.json(publicOrder(order));
});
