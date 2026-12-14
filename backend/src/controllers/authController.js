import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { signToken } from "../middleware/auth.js";
import { notifyAccountCreated } from "../services/notify.js";
import env from "../config/env.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const googleOAuthClient = new OAuth2Client();

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name) throw new AppError("Please enter your name.");
  if (!EMAIL_RE.test(email)) throw new AppError("Please enter a valid email address.");
  if (password.length < 6) throw new AppError("Password should be at least 6 characters.");
  if (await User.exists({ email })) throw new AppError("An account with this email already exists.", 409);

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    authProvider: "local",
  });
  notifyAccountCreated(user.toPublic()).catch((err) => console.error("[notify] account-created email failed:", err));
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const user = await User.findOne({ email }).select("+password");
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError("Incorrect email or password.", 401);

  if (!user.authProvider) {
    user.authProvider = "local";
    await user.save();
  }
  res.json({ token: signToken(user), user: user.toPublic() });
});

export const google = asyncHandler(async (req, res) => {
  if (!env.googleClientId) throw new AppError("Google sign-in is not configured.", 503);

  const credential = String(req.body.credential || "");
  if (!credential) throw new AppError("Google credential is required.", 400);

  let payload;
  try {
    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError("Google sign-in failed. Please try again.", 401);
  }

  if (!payload?.email_verified || !payload.email || !payload.sub) {
    throw new AppError("Google did not provide a verified email address.", 401);
  }

  const email = payload.email.trim().toLowerCase();
  let user = await User.findOne({ googleId: payload.sub }).select("+googleId");
  let created = false;

  if (!user) {
    user = await User.findOne({ email }).select("+googleId");
    if (user) {
      if (user.googleId && user.googleId !== payload.sub) {
        throw new AppError("This email is linked to a different Google account.", 409);
      }
      user.googleId = payload.sub;
      user.authProvider = user.authProvider || "local";
      await user.save();
    } else {
      const name = String(payload.name || email.split("@")[0]).trim().slice(0, 80) || "Book Haven Reader";
      const password = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
      try {
        user = await User.create({ name, email, password, googleId: payload.sub, authProvider: "google" });
        created = true;
      } catch (err) {
        if (err.code !== 11000) throw err;
        user = await User.findOne({ $or: [{ email }, { googleId: payload.sub }] }).select("+googleId");
        if (!user || (user.googleId && user.googleId !== payload.sub)) {
          throw new AppError("This email is linked to a different account.", 409);
        }
        if (!user.googleId) {
          user.googleId = payload.sub;
          user.authProvider = user.authProvider || "local";
          await user.save();
        }
      }
    }
  } else if (!user.authProvider) {
    user.authProvider = "google";
    await user.save();
  }

  if (created) {
    notifyAccountCreated(user.toPublic()).catch((err) => console.error("[notify] account-created email failed:", err));
  }
  res.json({ token: signToken(user), user: user.toPublic() });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!name) throw new AppError("Please enter your name.");
  if (name.length > 80) throw new AppError("Name must be 80 characters or fewer.");
  if (!EMAIL_RE.test(email)) throw new AppError("Please enter a valid email address.");
  if (email !== req.user.email && (await User.exists({ email }))) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, email } },
    { new: true, runValidators: true }
  );
  if (!user) throw new AppError("This account no longer exists.", 404);
  res.json({ user: user.toPublic() });
});

export const updateNotificationPreferences = asyncHandler(async (req, res) => {
  if (typeof req.body.email !== "boolean") {
    throw new AppError("Please choose whether to receive email order updates.");
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { "notificationPreferences.email": req.body.email } },
    { new: true, runValidators: true }
  );
  if (!user) throw new AppError("This account no longer exists.", 404);
  res.json({ user: user.toPublic() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");
  if (!user) throw new AppError("This account no longer exists.", 404);
  if (user.authProvider === "google") {
    throw new AppError("This account uses Google sign-in. Manage its password through Google.", 400);
  }

  const currentPassword = String(req.body.currentPassword || "");
  const newPassword = String(req.body.newPassword || "");
  if (!currentPassword || !newPassword) throw new AppError("Enter your current and new passwords.");
  if (newPassword.length < 6) throw new AppError("New password should be at least 6 characters.");
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new AppError("Current password is incorrect.", 401);
  }
  if (await bcrypt.compare(newPassword, user.password)) {
    throw new AppError("Choose a password different from your current one.");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: "Password updated successfully." });
});
