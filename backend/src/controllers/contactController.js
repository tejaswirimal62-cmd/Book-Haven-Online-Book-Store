import Message from "../models/Message.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const sendMessage = asyncHandler(async (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name?.trim() || !email?.trim() || !message?.trim()) throw new AppError("Please fill in all fields.");
  await Message.create({ name, email, message });
  res.status(201).json({ message: "Thanks — your message has been sent. We'll write back soon." });
});

export const listMessages = asyncHandler(async (_req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }).limit(200));
});
