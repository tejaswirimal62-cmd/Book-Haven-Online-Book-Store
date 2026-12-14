import Book from "../models/Book.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listBooks = asyncHandler(async (req, res) => {
  const filter = {};
  const genre = String(req.query.genre || "");
  const q = String(req.query.q || "").trim();
  if (genre && genre !== "All") filter.genre = genre;
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { author: rx }];
  }
  res.json(await Book.find(filter).sort({ id: 1 }));
});

export const getBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({ id: Number(req.params.id) });
  if (!book) throw new AppError("Book not found.", 404);
  res.json(book);
});

const pick = (b) => ({
  cover: b.cover,
  title: b.title,
  author: b.author,
  description: b.description,
  moral: b.moral,
  genre: b.genre,
  price: b.price,
  rating: b.rating,
});

export const createBook = asyncHandler(async (req, res) => {
  const last = await Book.findOne().sort({ id: -1 });
  const book = await Book.create({ id: (last?.id || 0) + 1, ...pick(req.body) });
  res.status(201).json(book);
});

export const updateBook = asyncHandler(async (req, res) => {
  const data = Object.fromEntries(Object.entries(pick(req.body)).filter(([, v]) => v !== undefined));
  const book = await Book.findOneAndUpdate({ id: Number(req.params.id) }, data, { new: true, runValidators: true });
  if (!book) throw new AppError("Book not found.", 404);
  res.json(book);
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findOneAndDelete({ id: Number(req.params.id) });
  if (!book) throw new AppError("Book not found.", 404);
  res.json({ message: "Book deleted." });
});
