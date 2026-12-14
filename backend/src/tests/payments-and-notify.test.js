import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// ── env must be set BEFORE the modules under test are imported ──
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bh-"));
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const keyFile = path.join(tmp, "key.pem");
fs.writeFileSync(keyFile, privateKey.export({ type: "pkcs8", format: "pem" }));

Object.assign(process.env, {
  JWT_SECRET: "x".repeat(32),
  BACKEND_URL: "https://shop.example.com",
  FRONTEND_URL: "https://shop.example.com",
  NOTIFY_PHONE: "9763946506",
  NOTIFY_EMAIL: "owner@example.test",
  NOTIFY_CHANNEL: "sms",
  GMAIL_USER: "",
  GMAIL_APP_PASSWORD: "",
  SMS_PROVIDER: "sparrow",
  SPARROW_TOKEN: "tok",
  SPARROW_IDENTITY: "BookHaven",
  CONNECTIPS_MERCHANT_ID: "123",
  CONNECTIPS_APP_ID: "BH-001-APP",
  CONNECTIPS_API_USERNAME: "BH-001-APP",
  CONNECTIPS_API_PASSWORD: "pw",
  CONNECTIPS_PRIVATE_KEY_PATH: keyFile,
});

const esewa = await import("../services/esewa.js");
const ips = await import("../services/connectips.js");
const notify = await import("../services/notify.js");
const phone = await import("../utils/phone.js");
const env = (await import("../config/env.js")).default;
const User = (await import("../models/User.js")).default;
const Order = (await import("../models/Order.js")).default;
const { autoShipPreparedOrders } = await import("../services/orderService.js");

const order = {
  orderNumber: "BH261207K3F9",
  total: 2150,
  items: [{ title: "Dune", qty: 2 }, { title: "Atomic Habits", qty: 1 }],
  shipping: {
    fullName: "Ram Sharma",
    email: "ram@example.test",
    phone: "9841234567",
    city: "Dhangadhi",
    address: "Hasanpur Road",
  },
  payment: { method: "esewa", transactionId: "000AF8" },
};

test("eSewa: HMAC-SHA256/base64 equals an independent computation (openssl + python)", () => {
  const sig = esewa.sign(
    "total_amount=100,transaction_uuid=11-201-13,product_code=EPAYTEST",
    "8gBm/:&EnhH.1/q"
  );
  assert.equal(sig, "5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=");
});

test("eSewa: payment form is signed and points back to our server", () => {
  const f = esewa.buildPaymentForm({ total: 2150, orderNumber: "BH1" }, "BH1A1");
  assert.equal(f.fields.total_amount, "2150");
  assert.equal(f.fields.success_url, "https://shop.example.com/api/payments/esewa/BH1A1/success");
  assert.equal(
    f.fields.signature,
    esewa.sign("total_amount=2150,transaction_uuid=BH1A1,product_code=EPAYTEST")
  );
});

test("eSewa: callback verification accepts genuine and rejects tampered data", () => {
  const data = { transaction_code: "X", status: "COMPLETE", total_amount: "2,150.0", transaction_uuid: "BH1A1",
    product_code: "EPAYTEST", signed_field_names: "transaction_code,status,total_amount,transaction_uuid,product_code" };
  data.signature = esewa.sign(
    "transaction_code=X,status=COMPLETE,total_amount=2,150.0,transaction_uuid=BH1A1,product_code=EPAYTEST"
  );
  const enc = (d) => Buffer.from(JSON.stringify(d)).toString("base64");
  assert.equal(esewa.verifyCallback(enc(data)).status, "COMPLETE");
  assert.equal(esewa.parseAmount("2,150.0"), 2150);
  assert.throws(() => esewa.verifyCallback(enc({ ...data, total_amount: "1.0" })), /signature/i);
});

test("ConnectIPS: TOKEN is a valid RSA-SHA256 signature of the documented string", () => {
  const f = ips.buildPaymentForm({ total: 2150, orderNumber: "BH261207K3F9" }, "BH261207K3F9A1");
  assert.equal(f.fields.TXNAMT, "215000"); // paisa
  assert.match(f.fields.TXNDATE, /^\d{2}-\d{2}-\d{4}$/);
  const message =
    "MERCHANTID=123,APPID=BH-001-APP,APPNAME=Book Haven,TXNID=BH261207K3F9A1," +
    `TXNDATE=${f.fields.TXNDATE},TXNCRNCY=NPR,TXNAMT=215000,REFERENCEID=BH261207K3F9A1,` +
    "REMARKS=Order BH261207K3F9,PARTICULARS=Book Haven books,TOKEN=TOKEN";
  const ok = crypto.verify("RSA-SHA256", Buffer.from(message), publicKey, Buffer.from(f.fields.TOKEN, "base64"));
  assert.equal(ok, true);
});

test("phones: Nepal formats are normalised", () => {
  assert.equal(phone.toLocalNepal("+977 9763946506"), "9763946506");
  assert.equal(phone.toInternationalNepal("9763946506"), "9779763946506");
  assert.equal(phone.isValidNepalMobile("9763946506"), true);
  assert.equal(phone.isValidNepalMobile("12345"), false);
});

test("notify: success message goes to 9763946506 through the SMS provider", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: new URLSearchParams(init.body) });
    return new Response(JSON.stringify({ response_code: 200 }), { status: 200 });
  };
  try {
    const r = await notify.notifyPaid(order);
    assert.deepEqual(r, { owner: true, customer: true });
    const owner = calls.find((c) => c.body.get("to") === "9763946506");
    assert.ok(owner, "owner number should receive a message");
    assert.match(owner.body.get("text"), /PAYMENT RECEIVED/);
    assert.match(owner.body.get("text"), /BH261207K3F9/);
    assert.match(owner.body.get("text"), /Rs\. 2,150/);
    assert.ok(calls.find((c) => c.body.get("to") === "9841234567"), "customer should be messaged too");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("notify: COD order confirmation goes to owner and customer", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: new URLSearchParams(init.body) });
    return new Response(JSON.stringify({ response_code: 200 }), { status: 200 });
  };
  try {
    const codOrder = { ...order, payment: { method: "cash_on_delivery" } };
    const result = await notify.notifyCodOrder(codOrder);
    assert.deepEqual(result, { owner: true, customer: true });

    const owner = calls.find((c) => c.body.get("to") === "9763946506");
    const customer = calls.find((c) => c.body.get("to") === "9841234567");
    assert.match(owner.body.get("text"), /CASH ON DELIVERY ORDER/);
    assert.match(owner.body.get("text"), /Cash due on delivery/);
    assert.match(owner.body.get("text"), /Customer phone: 9841234567/);
    assert.match(customer.body.get("text"), /cash when your order is delivered/i);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("notify: COD paid message confirms cash received at delivery", () => {
  const codOrder = { ...order, payment: { method: "cash_on_delivery" } };
  assert.match(notify.messages.customerPaid(codOrder), /received .* cash .* at delivery/i);
  assert.doesNotMatch(notify.messages.customerPaid(codOrder), /will deliver/i);
});

test("notify: tracking updates reach the customer with status, location, ETA, and note", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: new URLSearchParams(init.body) });
    return new Response(JSON.stringify({ response_code: 200 }), { status: 200 });
  };
  try {
    const trackingOrder = {
      ...order,
      orderStatus: "shipped",
      estimatedDeliveryAt: new Date("2026-12-10T00:00:00.000Z"),
      trackingLocation: "Boudha",
      trackingNote: "Parcel reached Boudha",
    };
    assert.equal(await notify.notifyTrackingUpdate(trackingOrder), true);

    const customer = calls.find((call) => call.body.get("to") === "9841234567");
    assert.ok(customer, "customer should receive the delivery update");
    assert.match(customer.body.get("text"), /Status: Shipped/);
    assert.match(customer.body.get("text"), /Current location: Boudha/);
    assert.match(customer.body.get("text"), /Estimated delivery: 2026-12-10/);
    assert.match(customer.body.get("text"), /Parcel reached Boudha/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("orders: prepared orders automatically become shipped after 48 hours", async () => {
  const now = new Date("2026-12-09T12:00:00.000Z");
  const dueOrder = { _id: "due-order", orderNumber: "BH261207K3F9" };
  const originalFind = Order.find;
  const originalFindOneAndUpdate = Order.findOneAndUpdate;
  const previousCustomerNotifications = env.notify.customer;
  let update;

  Order.find = async (filter) => {
    assert.equal(filter.orderStatus, "confirmed");
    assert.equal(filter.$or[0].preparingAt.$lte.getTime(), now.getTime() - 48 * 60 * 60 * 1000);
    return [dueOrder];
  };
  Order.findOneAndUpdate = async (_filter, change) => {
    update = change;
    return { ...dueOrder, ...change.$set };
  };
  env.notify.customer = false;

  try {
    assert.equal(await autoShipPreparedOrders(now), 1);
    assert.equal(update.$set.orderStatus, "shipped");
    assert.equal(update.$set.trackingUpdatedAt, now);
  } finally {
    Order.find = originalFind;
    Order.findOneAndUpdate = originalFindOneAndUpdate;
    env.notify.customer = previousCustomerNotifications;
  }
});

test("notify: email channel falls back to logs when Gmail credentials are missing", async () => {
  const previousChannel = env.notify.channel;
  const origErr = console.error;
  const origLog = console.log;
  const fallbackLogs = [];
  env.notify.channel = "email";
  console.error = () => {};
  console.log = (message) => fallbackLogs.push(String(message));
  try {
    const codOrder = { ...order, payment: { method: "cash_on_delivery" } };
    const result = await notify.notifyCodOrder(codOrder);
    assert.deepEqual(result, { owner: false, customer: false });
    assert.equal(fallbackLogs.filter((line) => line.startsWith("[notify:fallback]")).length, 2);
  } finally {
    env.notify.channel = previousChannel;
    console.error = origErr;
    console.log = origLog;
  }
});

test("notify: opted-out customers do not receive email order updates", async () => {
  const previousChannel = env.notify.channel;
  const originalFindById = User.findById;
  const originalError = console.error;
  const originalLog = console.log;
  const fallbackLogs = [];
  env.notify.channel = "email";
  User.findById = () => ({
    select: async () => ({ notificationPreferences: { email: false } }),
  });
  console.error = () => {};
  console.log = (message) => fallbackLogs.push(String(message));
  try {
    const codOrder = { ...order, user: "test-user-id", payment: { method: "cash_on_delivery" } };
    await notify.notifyCodOrder(codOrder);
    assert.equal(fallbackLogs.length, 1);
    assert.match(fallbackLogs[0], /owner\/cod/);
  } finally {
    env.notify.channel = previousChannel;
    User.findById = originalFindById;
    console.error = originalError;
    console.log = originalLog;
  }
});

test("notify: account-created email is addressed to the new user and falls back without Gmail", async () => {
  const origErr = console.error;
  const origLog = console.log;
  const fallbackLogs = [];
  console.error = () => {};
  console.log = (message) => fallbackLogs.push(String(message));
  try {
    const sent = await notify.notifyAccountCreated({ name: "Ram Sharma", email: "ram@example.test" });
    assert.equal(sent, false);
    assert.ok(fallbackLogs.some((line) => line.includes("account-created -> ram@example.test")));
    assert.ok(fallbackLogs.some((line) => line.includes("Welcome to Book Haven")));
  } finally {
    console.error = origErr;
    console.log = origLog;
  }
});

test("notify: a provider outage never throws (checkout must not break)", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("network down"); };
  const origErr = console.error, origLog = console.log;
  console.error = () => {}; console.log = () => {};
  try {
    assert.equal(await notify.sendMessage("9763946506", "hello"), false);
  } finally {
    globalThis.fetch = realFetch; console.error = origErr; console.log = origLog;
  }
});
