import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    bookId: { type: Number, required: true },
    title: String,
    author: String,
    cover: String,
    price: { type: Number, required: true }, // snapshot at purchase time (NPR)
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

export const PAYMENT_METHODS = ["esewa", "khalti", "connectips", "bank_transfer", "cash_on_delivery"];

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [itemSchema], required: true },

    shipping: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },

    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    total: { type: Number, required: true }, // NPR, whole rupees

    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      status: {
        type: String,
        enum: ["pending", "awaiting_verification", "paid", "failed"],
        default: "pending",
        index: true,
      },
      ref: { type: String, index: true }, // our unique id for the CURRENT attempt (eSewa uuid / ConnectIPS TXNID)
      attempts: { type: Number, default: 0 },
      gatewayId: String, // Khalti pidx
      transactionId: String, // gateway's final transaction code
      bankReference: String, // customer-supplied reference for bank transfers
      paidAt: Date,
      failureReason: String,
    },

    orderStatus: {
      type: String,
      enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    preparingAt: Date,
    estimatedDeliveryAt: Date,
    trackingLocation: { type: String, trim: true, maxlength: 120 },
    trackingNote: { type: String, trim: true, maxlength: 300 },
    trackingUpdatedAt: Date,

    notifications: {
      ownerSentAt: Date,
      customerSentAt: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
