import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    // Numeric id kept from the original frontend data so the UI works unchanged.
    id: { type: Number, required: true, unique: true, index: true },
    cover: { type: String, default: "" },
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    moral: { type: String, trim: true, default: "" },
    genre: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0, max: 1499.99 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.createdAt;
        delete ret.updatedAt;
        return ret;
      },
    },
  }
);

export default mongoose.model("Book", bookSchema);
