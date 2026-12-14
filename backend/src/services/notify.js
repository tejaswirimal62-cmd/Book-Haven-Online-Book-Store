/**
 * WhatsApp / SMS notifications.
 *
 * Channel is chosen with NOTIFY_CHANNEL = email | sms | whatsapp | both | none.
 * If a provider isn't configured (or channel is "none") the message is printed to the
 * server console instead, so checkout never breaks because of messaging.
 */
import env from "../config/env.js";
import nodemailer from "nodemailer";
import { rupees } from "../utils/money.js";
import { isValidNepalMobile, toInternationalNepal, toLocalNepal } from "../utils/phone.js";
import User from "../models/User.js";

const n = env.notify;
const TIMEOUT = 12000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const gmailTransport =
  n.gmailUser && n.gmailAppPassword
    ? nodemailer.createTransport({
        service: "gmail",
        auth: { user: n.gmailUser, pass: n.gmailAppPassword.replace(/\s/g, "") },
      })
    : null;

/* ───────────── low-level providers ───────────── */

async function sparrowSms(phone, text) {
  if (!n.sparrowToken || !n.sparrowIdentity) throw new Error("Sparrow SMS not configured");
  const res = await fetch("https://api.sparrowsms.com/v2/sms/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token: n.sparrowToken, from: n.sparrowIdentity, to: toLocalNepal(phone), text }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.response_code !== 200) throw new Error(`Sparrow: ${JSON.stringify(json)}`);
}

async function aakashSms(phone, text) {
  if (!n.aakashToken) throw new Error("Aakash SMS not configured");
  const res = await fetch("https://sms.aakashsms.com/sms/v3/send", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ auth_token: n.aakashToken, to: toLocalNepal(phone), text }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(`Aakash: ${JSON.stringify(json)}`);
}

async function twilio(to, from, text) {
  if (!n.twilioSid || !n.twilioToken || !from) throw new Error("Twilio not configured");
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${n.twilioSid}/Messages.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${n.twilioSid}:${n.twilioToken}`).toString("base64")}`,
    },
    body: new URLSearchParams({ To: to, From: from, Body: text }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error(`Twilio: ${res.status} ${await res.text()}`);
}

async function whatsappCloud(phone, text) {
  if (!n.waToken || !n.waPhoneNumberId) throw new Error("WhatsApp Cloud API not configured");
  // Template variables may not contain newlines/tabs, so flatten the message.
  const flat = text.replace(/\s*\n+\s*/g, " | ").slice(0, 1000);
  const res = await fetch(`https://graph.facebook.com/v21.0/${n.waPhoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${n.waToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toInternationalNepal(phone),
      type: "template",
      template: {
        name: n.waTemplate,
        language: { code: n.waTemplateLang },
        components: [{ type: "body", parameters: [{ type: "text", text: flat }] }],
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error(`WhatsApp Cloud: ${res.status} ${await res.text()}`);
}

const sendSms = (phone, text) => {
  if (n.smsProvider === "aakash") return aakashSms(phone, text);
  if (n.smsProvider === "twilio") return twilio(`+${toInternationalNepal(phone)}`, n.twilioSmsFrom, text);
  return sparrowSms(phone, text);
};

const sendWhatsapp = (phone, text) => {
  if (n.whatsappProvider === "twilio")
    return twilio(`whatsapp:+${toInternationalNepal(phone)}`, n.twilioWhatsappFrom, text);
  return whatsappCloud(phone, text);
};

/* ───────────── public API ───────────── */

/** Send one text to one phone. Never throws. Returns true if at least one channel delivered to the provider. */
export async function sendMessage(phone, text, label = "message") {
  if (!isValidNepalMobile(phone)) {
    console.warn(`[notify] skipped ${label}: "${phone}" is not a valid Nepal mobile number`);
    return false;
  }

  const wanted = [];
  if (n.channel === "sms" || n.channel === "both") wanted.push(["sms", sendSms]);
  if (n.channel === "whatsapp" || n.channel === "both") wanted.push(["whatsapp", sendWhatsapp]);

  if (!wanted.length) {
    console.log(`[notify:console] ${label} -> ${phone}\n${text}\n`);
    return false;
  }

  let delivered = false;
  for (const [name, fn] of wanted) {
    try {
      await fn(phone, text);
      delivered = true;
      console.log(`[notify] ${label} sent via ${name} to ${phone}`);
    } catch (err) {
      console.error(`[notify] ${name} failed for ${label} -> ${phone}: ${err.message}`);
    }
  }
  if (!delivered) console.log(`[notify:fallback] ${label} -> ${phone}\n${text}\n`);
  return delivered;
}

async function sendEmail(email, subject, text) {
  if (!gmailTransport) throw new Error("Gmail SMTP is not configured");
  if (!EMAIL_RE.test(String(email || ""))) throw new Error("Notification recipient email is missing or invalid");
  await gmailTransport.sendMail({
    from: `Book Haven <${n.gmailUser}>`,
    to: email,
    subject,
    text,
  });
}

async function sendNotification(email, phone, text, label, subject) {
  if (n.channel !== "email") return sendMessage(phone, text, label);
  try {
    await sendEmail(email, subject, text);
    console.log(`[notify] ${label} sent via email`);
    return true;
  } catch (err) {
    console.error(`[notify] email failed for ${label}: ${err.message}`);
    console.log(`[notify:fallback] ${label}\n${text}\n`);
    return false;
  }
}

async function customerEmailNotificationsEnabled(order) {
  if (n.channel !== "email" || !order.user) return true;
  const user = await User.findById(order.user).select("notificationPreferences");
  return user?.notificationPreferences?.email !== false;
}

/* ───────────── message templates (plain ASCII keeps SMS segments cheap) ───────────── */

const METHOD_LABEL = {
  esewa: "eSewa",
  khalti: "Khalti",
  connectips: "ConnectIPS",
  bank_transfer: "Bank transfer",
  cash_on_delivery: "Cash on delivery",
};
const itemsLine = (o) => o.items.map((i) => `${i.qty} x ${i.title}`).join(", ");
const ORDER_STATUS_LABEL = {
  pending: "Order placed",
  confirmed: "Preparing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const messages = {
  accountCreated: (user) =>
    `Hello ${user.name},\n\n` +
    `Welcome to Book Haven! Your account has been created successfully.\n\n` +
    `You can now sign in with this email address and start exploring our books.\n\n` +
    `Happy reading,\nBook Haven`,

  ownerPaid: (o) =>
    `Book Haven: PAYMENT RECEIVED\n` +
    `Order ${o.orderNumber} - ${rupees(o.total)} via ${METHOD_LABEL[o.payment.method]}\n` +
    `Txn: ${o.payment.transactionId || o.payment.bankReference || "-"}\n` +
    `Customer: ${o.shipping.fullName}, ${o.shipping.phone}\n` +
    `Items: ${itemsLine(o)}\n` +
    `Deliver to: ${o.shipping.address}, ${o.shipping.city}`,

  customerPaid: (o) =>
    o.payment.method === "cash_on_delivery"
      ? `Book Haven: Thank you, ${o.shipping.fullName.split(" ")[0]}! ` +
        `We received ${rupees(o.total)} cash for order ${o.orderNumber} at delivery.`
      : `Book Haven: Thank you, ${o.shipping.fullName.split(" ")[0]}! ` +
        `We received ${rupees(o.total)} for order ${o.orderNumber} (${METHOD_LABEL[o.payment.method]}). ` +
        `We will deliver to ${o.shipping.city} soon.`,

  ownerBankPending: (o) =>
    `Book Haven: BANK TRANSFER to verify\n` +
    `Order ${o.orderNumber} - ${rupees(o.total)}\n` +
    `Ref: ${o.payment.bankReference}\n` +
    `Customer: ${o.shipping.fullName}, ${o.shipping.phone}`,

  ownerCodOrder: (o) =>
    `Book Haven: CASH ON DELIVERY ORDER\n` +
    `Order ${o.orderNumber} - ${rupees(o.total)}\n` +
    `Cash due on delivery\n` +
    `Customer: ${o.shipping.fullName}\n` +
    `Customer phone: ${o.shipping.phone}\n` +
    `Items: ${itemsLine(o)}\n` +
    `Deliver to: ${o.shipping.address}, ${o.shipping.city}`,

  customerCodOrder: (o) =>
    `Book Haven: Order ${o.orderNumber} is confirmed. ` +
    `${rupees(o.total)} is due in cash when your order is delivered to ${o.shipping.city}.`,

  customerTrackingUpdate: (o) => {
    const lines = [
      `Book Haven: Delivery update for order ${o.orderNumber}`,
      `Status: ${ORDER_STATUS_LABEL[o.orderStatus] || o.orderStatus}`,
    ];
    if (o.trackingLocation) lines.push(`Current location: ${o.trackingLocation}`);
    if (o.estimatedDeliveryAt) {
      lines.push(`Estimated delivery: ${new Date(o.estimatedDeliveryAt).toISOString().slice(0, 10)}`);
    }
    if (o.trackingNote) lines.push(`Update: ${o.trackingNote}`);
    return lines.join("\n");
  },
};

export async function notifyAccountCreated(user) {
  const text = messages.accountCreated(user);
  try {
    await sendEmail(user.email, "Welcome to Book Haven", text);
    console.log(`[notify] account-created email sent to ${user.email}`);
    return true;
  } catch (err) {
    console.error(`[notify] email failed for account-created -> ${user.email}: ${err.message}`);
    console.log(`[notify:fallback] account-created -> ${user.email}\n${text}\n`);
    return false;
  }
}

export async function notifyCodOrder(order) {
  const jobs = [
    sendNotification(
      n.ownerEmail,
      n.ownerPhone,
      messages.ownerCodOrder(order),
      `owner/cod ${order.orderNumber}`,
      `Cash-on-delivery order ${order.orderNumber}`
    ),
  ];
  if (n.customer && (await customerEmailNotificationsEnabled(order))) {
    jobs.push(
      sendNotification(
        order.shipping.email,
        order.shipping.phone,
        messages.customerCodOrder(order),
        `customer/cod ${order.orderNumber}`,
        `Your Book Haven order ${order.orderNumber}`
      )
    );
  }
  const [owner, customer] = await Promise.all(jobs);
  return { owner, customer };
}

/** Called exactly once per order, by the request that wins the "unpaid -> paid" transition. */
export async function notifyPaid(order) {
  const jobs = [
    sendNotification(
      n.ownerEmail,
      n.ownerPhone,
      messages.ownerPaid(order),
      `owner/paid ${order.orderNumber}`,
      `Payment received for order ${order.orderNumber}`
    ),
  ];
  if (n.customer && (await customerEmailNotificationsEnabled(order))) {
    jobs.push(
      sendNotification(
        order.shipping.email,
        order.shipping.phone,
        messages.customerPaid(order),
        `customer/paid ${order.orderNumber}`,
        `Payment update for order ${order.orderNumber}`
      )
    );
  }
  const [owner, customer] = await Promise.all(jobs);
  return { owner, customer };
}

export async function notifyTrackingUpdate(order) {
  if (!n.customer || !(await customerEmailNotificationsEnabled(order))) return false;
  return sendNotification(
    order.shipping.email,
    order.shipping.phone,
    messages.customerTrackingUpdate(order),
    `customer/tracking ${order.orderNumber}`,
    `Delivery update for your Book Haven order ${order.orderNumber}`
  );
}

export const notifyBankPending = (order) =>
  sendNotification(
    n.ownerEmail,
    n.ownerPhone,
    messages.ownerBankPending(order),
    `owner/bank-pending ${order.orderNumber}`,
    `Bank transfer to verify for order ${order.orderNumber}`
  );
