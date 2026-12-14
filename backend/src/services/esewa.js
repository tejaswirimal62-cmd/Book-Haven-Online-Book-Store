import crypto from "node:crypto";
import env from "../config/env.js";
import AppError from "../utils/AppError.js";

/** eSewa ePay v2: HMAC-SHA256 over "k1=v1,k2=v2", base64 encoded. */
export function sign(message, secret = env.esewa.secretKey) {
  return crypto.createHmac("sha256", secret).update(message).digest("base64");
}

const safeEqual = (a, b) => {
  const A = Buffer.from(String(a));
  const B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
};

/** Fields the browser must POST (as a form) to eSewa. */
export function buildPaymentForm(order, ref) {
  const total = String(order.total);
  const fields = {
    amount: total,
    tax_amount: "0",
    product_service_charge: "0",
    product_delivery_charge: "0",
    total_amount: total,
    transaction_uuid: ref,
    product_code: env.esewa.productCode,
    success_url: `${env.backendUrl}/api/payments/esewa/${ref}/success`,
    failure_url: `${env.backendUrl}/api/payments/esewa/${ref}/failure`,
    signed_field_names: "total_amount,transaction_uuid,product_code",
  };
  fields.signature = sign(
    `total_amount=${fields.total_amount},transaction_uuid=${fields.transaction_uuid},product_code=${fields.product_code}`
  );
  return { type: "form", method: "POST", url: env.esewa.formUrl, fields };
}

/** Decode + verify the base64 `data` eSewa appends to the success URL. */
export function verifyCallback(dataB64) {
  if (!dataB64) throw new AppError("Missing eSewa response.", 400);
  let data;
  try {
    data = JSON.parse(Buffer.from(String(dataB64), "base64").toString("utf8"));
  } catch {
    throw new AppError("Unreadable eSewa response.", 400);
  }
  const names = String(data.signed_field_names || "").split(",").filter(Boolean);
  if (!names.length || !data.signature) throw new AppError("Unsigned eSewa response.", 400);
  const message = names.map((n) => `${n}=${data[n]}`).join(",");
  if (!safeEqual(sign(message), data.signature)) throw new AppError("eSewa signature mismatch.", 400);
  return data;
}

/** eSewa returns amounts like "1,100.0" – normalise to a number. */
export const parseAmount = (v) => Number(String(v).replace(/,/g, ""));

/** Server-to-server double check; never trust the browser redirect alone. */
export async function checkStatus({ ref, total }) {
  const url = new URL(env.esewa.statusUrl);
  url.searchParams.set("product_code", env.esewa.productCode);
  url.searchParams.set("total_amount", String(total));
  url.searchParams.set("transaction_uuid", ref);
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new AppError("Could not verify the payment with eSewa.", 502);
  return res.json(); // { status: "COMPLETE" | "PENDING" | "CANCELED" | "NOT_FOUND" ..., ref_id, ... }
}
