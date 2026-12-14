// npm run seed  -> loads the 12 original books and creates the admin account.
import fs from "node:fs";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import env from "../config/env.js";
import { connectDB } from "../config/db.js";
import Book from "../models/Book.js";
import User from "../models/User.js";

const books = JSON.parse(fs.readFileSync(new URL("./books.json", import.meta.url), "utf8"));

await connectDB();

for (const b of books) await Book.updateOne({ id: b.id }, { $set: b }, { upsert: true, runValidators: true });
console.log(`Books upserted: ${books.length}`);

if (env.admin.email && env.admin.password) {
  const email = env.admin.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    console.log(`Admin already exists: ${email}`);
  } else {
    await User.create({ name: env.admin.name, email, password: await bcrypt.hash(env.admin.password, 12), role: "admin" });
    console.log(`Admin created: ${email}`);
  }
} else {
  console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set – skipped admin creation.");
}

await mongoose.disconnect();
