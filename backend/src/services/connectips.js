import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import env from "../config/env.js";
import AppError from "../utils/AppError.js";
import { toPaisa } from "../utils/money.js";

const cfg = env.connectips;

export const isConfigured = () =>
  Boolean(cfg.merchantId && cfg.appId && cfg.apiUsername && cfg.apiPassword && fs.existsSync(path.resolve(cfg.privateKeyPath)));

let privateKey;
function getKey() {
  if (!privateKey) {
    const file = path.resolve(cfg.privateKeyPath);
    if (!fs.existsSync(file)) throw new AppError("ConnectIPS private key file not found on the server.", 503);
    privateKey = crypto.createPrivateKey(fs.readFileSync(file));
  }
  return privateKey;
}

/** RSA-SHA256 signature, base64. NCHL calls this the TOKEN. */
export function signToken(message, key = getKey()) {
  return crypto.sign("RSA-SHA256", Buffer.from(message, "utf8"), key).toString("base64");
}

// dd-MM-yyyy in Nepal time
const txnDate = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", day: "2-digit", month: "2-digit", year: "numeric" })
    .format(new Date())
    .replace(/\//g, "-");

export function buildPaymentForm(order, ref) {
  if (!isConfigured()) throw new AppError("ConnectIPS is not configured on the server yet.", 503);
  const fields = {
    MERCHANTID: cfg.merchantId,
    APPID: cfg.appId,
    APPNAME: cfg.appName,
    TXNID: ref,
    TXNDATE: txnDate(),
    TXNCRNCY: "NPR",
    TXNAMT: String(toPaisa(order.total)), // paisa
    REFERENCEID: ref,
    REMARKS: `Order ${order.orderNumber}`.slice(0, 50),
    PARTICULARS: "Book Haven books".slice(0, 50),
  };
  const message = [
    "MERCHANTID", "APPID", "APPNAME", "TXNID", "TXNDATE", "TXNCRNCY", "TXNAMT", "REFERENCEID", "REMARKS", "PARTICULARS",
  ]
    .map((k) => `${k}=${fields[k]}`)
    .join(",") + ",TOKEN=TOKEN";
  fields.TOKEN = signToken(message);
  return { type: "form", method: "POST", url: cfg.gatewayUrl, fields };
}

/** Server-to-server validation. NCHL replies { status: "SUCCESS" | "FAILED", statusDesc, ... } */
export async function validateTxn({ ref, totalNpr }) {
  if (!isConfigured()) throw new AppError("ConnectIPS is not configured on the server yet.", 503);
  const txnAmt = toPaisa(totalNpr);
  const token = signToken(`MERCHANTID=${cfg.merchantId},APPID=${cfg.appId},REFERENCEID=${ref},TXNAMT=${txnAmt}`);
  const res = await fetch(cfg.validateUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${cfg.apiUsername}:${cfg.apiPassword}`).toString("base64")}`,
    },
    body: JSON.stringify({ merchantId: cfg.merchantId, appId: cfg.appId, referenceId: ref, txnAmt, token }),
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) console.error("ConnectIPS validate error:", res.status, json);
  return { ok: res.ok && String(json.status).toUpperCase() === "SUCCESS", raw: json };
}
