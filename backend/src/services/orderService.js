import crypto from "node:crypto";
import env from "../config/env.js";
import Book from "../models/Book.js";
import Order, { PAYMENT_METHODS } from "../models/Order.js";
import AppError from "../utils/AppError.js";
import { isValidNepalMobile, toLocalNepal } from "../utils/phone.js";
import * as esewa from "./esewa.js";
import * as khalti from "./khalti.js";
import * as connectips from "./connectips.js";
import { notifyPaid, notifyBankPending, notifyCodOrder, notifyTrackingUpdate } from "./notify.js";

/* ───────────── helpers ───────────── */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const randomCode = (len) =>
  Array.from({ length: len }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");

function generateOrderNumber() {
  const d = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", year: "2-digit", month: "2-digit", day: "2-digit" })
    .format(new Date())
    .split("/")
    .reverse()
    .join(""); // yymmdd
  return `BH${d}${randomCode(4)}`; // e.g. BH261207K3F9
}

export function calcTotals(subtotal) {
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= env.store.freeDeliveryAbove ? 0 : env.store.deliveryFee;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

const PREPARING_DURATION_MS = 2 * 24 * 60 * 60 * 1000;

export async function autoShipPreparedOrders(now = new Date()) {
  const cutoff = new Date(now.getTime() - PREPARING_DURATION_MS);
  const dueFilter = {
    orderStatus: "confirmed",
    $or: [
      { preparingAt: { $lte: cutoff } },
      { preparingAt: { $exists: false }, updatedAt: { $lte: cutoff } },
    ],
  };
  const dueOrders = await Order.find(dueFilter);
  let transitioned = 0;

  for (const dueOrder of dueOrders) {
    const updated = await Order.findOneAndUpdate(
      { _id: dueOrder._id, ...dueFilter },
      {
        $set: {
          orderStatus: "shipped",
          trackingUpdatedAt: now,
          trackingNote: "Order status automatically updated after 2 days in preparation.",
        },
        $unset: { preparingAt: "" },
      },
      { new: true }
    );
    if (!updated) continue;

    transitioned += 1;
    notifyTrackingUpdate(updated).catch((err) => console.error("[notify] automatic shipping update failed:", err));
  }

  return transitioned;
}

export function bankDetails() {
  const b = env.bank;
  return { bankName: b.name, accountName: b.accountName, accountNumber: b.accountNumber, branch: b.branch };
}

export function validateShipping(s = {}) {
  const clean = {
    fullName: String(s.fullName || "").trim(),
    phone: String(s.phone || "").trim(),
    city: String(s.city || "").trim(),
    address: String(s.address || "").trim(),
  };
  if (clean.fullName.length < 2) throw new AppError("Please enter your full name.");
  if (!isValidNepalMobile(clean.phone)) throw new AppError("Please enter a valid Nepal mobile number (e.g. 98XXXXXXXX).");
  if (clean.city.length < 2) throw new AppError("Please enter your city.");
  if (clean.address.length < 4) throw new AppError("Please enter your delivery address.");
  clean.phone = toLocalNepal(clean.phone);
  return clean;
}

/** Prices always come from the database – never from the browser. */
async function buildItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw new AppError("Your cart is empty.");
  if (rawItems.length > 50) throw new AppError("Too many items in one order.");

  const qtyById = new Map();
  for (const it of rawItems) {
    const id = Number(it?.id);
    const qty = Number(it?.qty);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 20)
      throw new AppError("Invalid item in cart.");
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const books = await Book.find({ id: { $in: [...qtyById.keys()] } });
  if (books.length !== qtyById.size) throw new AppError("Some books in your cart are no longer available.");

  return books.map((b) => ({
    bookId: b.id,
    title: b.title,
    author: b.author,
    cover: b.cover,
    price: b.price,
    qty: Math.min(qtyById.get(b.id), 20),
  }));
}

/* ───────────── create / pay ───────────── */

export async function createOrder({ user, items, shipping, paymentMethod }) {
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new AppError("Please choose a payment method.");
  const cleanShipping = { ...validateShipping(shipping), email: user.email };
  const lines = await buildItems(items);
  const totals = calcTotals(lines.reduce((s, l) => s + l.price * l.qty, 0));

  let order;
  for (let i = 0; i < 5 && !order; i++) {
    try {
      order = await Order.create({
        orderNumber: generateOrderNumber(),
        user: user._id,
        items: lines,
        shipping: cleanShipping,
        ...totals,
        payment: { method: paymentMethod },
      });
    } catch (e) {
      if (e.code !== 11000) throw e; // order-number collision -> retry
    }
  }
  if (!order) throw new AppError("Could not create the order. Please try again.", 500);

  try {
    const payment = await initiatePayment(order, user);
    return { order, payment };
  } catch (err) {
    // Gateway misconfigured/down: keep the order so the customer can retry with another method.
    order.payment.status = "failed";
    order.payment.failureReason = err.message;
    await order.save();
    err.orderNumber = order.orderNumber;
    throw err;
  }
}

/** Starts (or restarts) a payment attempt and returns what the browser must do next. */
export async function initiatePayment(order, user) {
  const method = order.payment.method;

  if (method === "cash_on_delivery") {
    order.payment.status = "pending";
    order.orderStatus = "confirmed";
    order.preparingAt = new Date();
    await order.save();
    notifyCodOrder(order).catch((e) => console.error("[notify] unexpected error:", e));
    return { type: "cod", orderNumber: order.orderNumber, amount: order.total };
  }

  if (method === "bank_transfer") {
    if (!env.bank.accountNumber) throw new AppError("Bank transfer details are not set up yet.", 503);
    order.payment.status = "awaiting_verification";
    await order.save();
    return { type: "bank", details: bankDetails(), orderNumber: order.orderNumber, amount: order.total };
  }

  order.payment.attempts += 1;
  order.payment.ref = `${order.orderNumber}A${order.payment.attempts}`;
  order.payment.status = "pending";
  order.payment.failureReason = undefined;

  if (method === "esewa") {
    const form = esewa.buildPaymentForm(order, order.payment.ref);
    await order.save();
    return form;
  }

  if (method === "khalti") {
    const k = await khalti.initiate(order, order.payment.ref, user);
    order.payment.gatewayId = k.pidx;
    await order.save();
    return { type: "redirect", url: k.payment_url };
  }

  if (method === "connectips") {
    const form = connectips.buildPaymentForm(order, order.payment.ref);
    await order.save();
    return form;
  }

  throw new AppError("Unsupported payment method.");
}

/* ───────────── state transitions (idempotent) ───────────── */

/**
 * unpaid -> paid. Only the request that wins this atomic update sends the notifications,
 * so refreshes / double redirects / replayed callbacks can never message twice.
 */
export async function finalizePaid(order, { transactionId, bankReference, orderStatus = "confirmed" } = {}) {
  const set = {
    "payment.status": "paid",
    "payment.paidAt": new Date(),
    orderStatus,
    preparingAt: orderStatus === "confirmed" ? new Date() : null,
  };
  if (transactionId) set["payment.transactionId"] = transactionId;
  if (bankReference) set["payment.bankReference"] = bankReference;

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, "payment.status": { $ne: "paid" } },
    { $set: set },
    { new: true }
  );
  if (!updated) return { order: await Order.findById(order._id), firstTime: false };

  notifyPaid(updated)
    .then((r) =>
      Order.updateOne(
        { _id: updated._id },
        {
          $set: {
            ...(r.owner ? { "notifications.ownerSentAt": new Date() } : {}),
            ...(r.customer ? { "notifications.customerSentAt": new Date() } : {}),
          },
        }
      )
    )
    .catch((e) => console.error("[notify] unexpected error:", e));

  return { order: updated, firstTime: true };
}

/** pending -> failed (never touches a paid order). */
export async function finalizeFailed(order, reason) {
  await Order.updateOne(
    { _id: order._id, "payment.status": "pending" },
    { $set: { "payment.status": "failed", "payment.failureReason": reason || "Payment was not completed." } }
  );
}

export async function submitBankReference(order, reference) {
  const ref = String(reference || "").trim();
  if (ref.length < 4 || ref.length > 80) throw new AppError("Please enter the bank transaction/reference number.");
  order.payment.bankReference = ref;
  await order.save();
  notifyBankPending(order).catch((e) => console.error("[notify] unexpected error:", e));
  return order;
}
