import mongoose from "mongoose";
import app from "./app.js";
import env, { assertRequiredEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { autoShipPreparedOrders } from "./services/orderService.js";

assertRequiredEnv();
await connectDB();

const runAutoShipping = () => {
  autoShipPreparedOrders().catch((err) => console.error("[orders] automatic shipping update failed:", err));
};
runAutoShipping();
const autoShippingTimer = setInterval(runAutoShipping, 60 * 1000);
autoShippingTimer.unref();

const server = app.listen(env.port, () => {
  console.log(`Book Haven API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

const shutdown = async () => {
  clearInterval(autoShippingTimer);
  server.close();
  await mongoose.disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
