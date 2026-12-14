// npm run order:verify -- BH261207K3F9
// Marks a bank-transfer order as paid after you've confirmed the money arrived in your account.
// This also sends the "payment received" WhatsApp/SMS messages.
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Order from "../models/Order.js";
import { finalizePaid } from "../services/orderService.js";

const orderNumber = process.argv[2];
if (!orderNumber) {
  console.error("Usage: npm run order:verify -- <ORDER_NUMBER>");
  process.exit(1);
}

await connectDB();
const order = await Order.findOne({ orderNumber });
if (!order) console.error("Order not found.");
else if (order.payment.method !== "bank_transfer") console.error("That order was not a bank transfer.");
else {
  const { firstTime } = await finalizePaid(order, { bankReference: order.payment.bankReference });
  console.log(firstTime ? `Order ${orderNumber} marked as PAID. Notifications sent.` : "Order was already paid.");
  await new Promise((r) => setTimeout(r, 3000)); // let async notifications finish
}
await mongoose.disconnect();
