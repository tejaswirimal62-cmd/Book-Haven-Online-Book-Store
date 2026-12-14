import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    googleId: { type: String, unique: true, sparse: true, select: false },
    authProvider: { type: String, enum: ["local", "google"] },
    notificationPreferences: {
      email: { type: Boolean, default: true },
    },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    // Wishlist stores the numeric Book "id" values (same ids the original frontend used).
    wishlist: { type: [Number], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    authProvider: this.authProvider || (this.googleId ? "google" : "local"),
    notificationPreferences: { email: this.notificationPreferences?.email !== false },
  };
};

export default mongoose.model("User", userSchema);
