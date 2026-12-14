/**
 * Gateway return URLs. The browser lands here after paying; we verify with the gateway
 * server-to-server, update the order, then redirect the customer back to the React app.
 */
import env from "../config/env.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import { toPaisa } from "../utils/money.js";
import * as esewa from "../services/esewa.js";
import * as khalti from "../services/khalti.js";
import * as connectips from "../services/connectips.js";
import { finalizePaid, finalizeFailed } from "../services/orderService.js";

const back = (res, orderNumber, status) =>
  res.redirect(`${env.frontendUrl}/?page=payment-result&order=${encodeURIComponent(orderNumber || "")}&status=${status}`);

/* ───────────── eSewa ───────────── */

export const esewaSuccess = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ "payment.ref": req.params.ref, "payment.method": "esewa" });
  if (!order) return back(res, "", "failed");
  if (order.payment.status === "paid") return back(res, order.orderNumber, "success");

  try {
    const data = esewa.verifyCallback(req.query.data);
    const amountOk = esewa.parseAmount(data.total_amount) === order.total;
    const sameTxn = data.transaction_uuid === order.payment.ref && data.product_code === env.esewa.productCode;

    if (data.status === "COMPLETE" && amountOk && sameTxn) {
      const check = await esewa.checkStatus({ ref: order.payment.ref, total: order.total });
      if (check.status === "COMPLETE") {
        await finalizePaid(order, { transactionId: data.transaction_code || check.ref_id });
        return back(res, order.orderNumber, "success");
      }
    }
    await finalizeFailed(order, "eSewa did not confirm the payment.");
    return back(res, order.orderNumber, "failed");
  } catch (err) {
    console.error("eSewa verification error:", err.message);
    await finalizeFailed(order, "eSewa payment could not be verified.");
    return back(res, order.orderNumber, "failed");
  }
});

export const esewaFailure = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ "payment.ref": req.params.ref, "payment.method": "esewa" });
  if (!order) return back(res, "", "failed");
  await finalizeFailed(order, "Payment was cancelled or failed on eSewa.");
  return back(res, order.orderNumber, order.payment.status === "paid" ? "success" : "failed");
});

/* ───────────── Khalti ───────────── */

export const khaltiReturn = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ "payment.ref": req.params.ref, "payment.method": "khalti" });
  if (!order) return back(res, "", "failed");
  if (order.payment.status === "paid") return back(res, order.orderNumber, "success");

  const pidx = String(req.query.pidx || "");
  if (!pidx || pidx !== order.payment.gatewayId) {
    await finalizeFailed(order, "Khalti response did not match this order.");
    return back(res, order.orderNumber, "failed");
  }

  try {
    const result = await khalti.lookup(pidx); // authoritative
    if (result.status === "Completed" && Number(result.total_amount) === toPaisa(order.total)) {
      await finalizePaid(order, { transactionId: result.transaction_id });
      return back(res, order.orderNumber, "success");
    }
    if (result.status === "Pending" || result.status === "Initiated") return back(res, order.orderNumber, "pending");
    await finalizeFailed(order, `Khalti payment status: ${result.status}`);
    return back(res, order.orderNumber, "failed");
  } catch (err) {
    console.error("Khalti lookup error:", err.message);
    return back(res, order.orderNumber, "pending"); // don't mark failed if we simply couldn't reach Khalti
  }
});

/* ───────────── ConnectIPS ───────────── */
// NCHL has you register ONE success URL and ONE failure URL for your app, so the transaction is
// identified by the TXNID we sent (= payment.ref). Accept GET or POST in case NCHL posts it.

const txnIdFrom = (req) => String(req.query.TXNID || req.body?.TXNID || req.query.txnId || "");

export const connectipsSuccess = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ "payment.ref": txnIdFrom(req), "payment.method": "connectips" });
  if (!order) return back(res, "", "failed");
  if (order.payment.status === "paid") return back(res, order.orderNumber, "success");

  try {
    const v = await connectips.validateTxn({ ref: order.payment.ref, totalNpr: order.total });
    if (v.ok) {
      await finalizePaid(order, { transactionId: v.raw.referenceId || order.payment.ref });
      return back(res, order.orderNumber, "success");
    }
    await finalizeFailed(order, v.raw?.statusDesc || "ConnectIPS did not confirm the payment.");
    return back(res, order.orderNumber, "failed");
  } catch (err) {
    console.error("ConnectIPS validation error:", err.message);
    return back(res, order.orderNumber, "pending");
  }
});

export const connectipsFailure = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ "payment.ref": txnIdFrom(req), "payment.method": "connectips" });
  if (!order) return back(res, "", "failed");
  await finalizeFailed(order, "Payment was cancelled or failed on ConnectIPS.");
  return back(res, order.orderNumber, order.payment.status === "paid" ? "success" : "failed");
});

/* ───────────── which methods can the customer use right now? ───────────── */

export const methods = (_req, res) => {
  res.json([
    { id: "esewa", label: "eSewa", hint: "Pay with your eSewa wallet", enabled: true },
    { id: "khalti", label: "Khalti", hint: "Pay with your Khalti wallet", enabled: khalti.isConfigured() },
    { id: "connectips", label: "ConnectIPS", hint: "Pay directly from your bank account", enabled: connectips.isConfigured() },
    { id: "bank_transfer", label: "Bank Transfer", hint: "Transfer to our bank account, we confirm manually", enabled: Boolean(env.bank.accountNumber) },
    { id: "cash_on_delivery", label: "Cash on Delivery", hint: "Pay in cash when your order arrives", enabled: true },
  ]);
};
