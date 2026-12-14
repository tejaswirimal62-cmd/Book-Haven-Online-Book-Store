import env from "../config/env.js";
import AppError from "../utils/AppError.js";
import { toPaisa } from "../utils/money.js";
import { toLocalNepal, isValidNepalMobile } from "../utils/phone.js";

export const isConfigured = () => Boolean(env.khalti.secretKey);

async function khaltiPost(path, body) {
  const res = await fetch(`${env.khalti.baseUrl}${path}`, {
    method: "POST",
    headers: { Authorization: `Key ${env.khalti.secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("Khalti error:", res.status, json);
    throw new AppError(json?.detail || "Khalti could not start the payment.", 502);
  }
  return json;
}

/** Step 1 – returns { pidx, payment_url, expires_at }. User is redirected to payment_url. */
export async function initiate(order, ref, user) {
  if (!isConfigured()) throw new AppError("Khalti is not configured on the server yet.", 503);
  const customer = { name: order.shipping.fullName, email: user.email };
  if (isValidNepalMobile(order.shipping.phone)) customer.phone = toLocalNepal(order.shipping.phone);

  return khaltiPost("/epayment/initiate/", {
    return_url: `${env.backendUrl}/api/payments/khalti/${ref}/return`,
    website_url: env.frontendUrl,
    amount: toPaisa(order.total), // Khalti works in paisa
    purchase_order_id: ref,
    purchase_order_name: `Book Haven order ${order.orderNumber}`,
    customer_info: customer,
  });
}

/** Step 2 – authoritative status. Completed | Pending | Initiated | Refunded | Expired | User canceled */
export const lookup = (pidx) => khaltiPost("/epayment/lookup/", { pidx });
