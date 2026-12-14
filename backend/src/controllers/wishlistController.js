import Book from "../models/Book.js";
import asyncHandler from "../utils/asyncHandler.js";

const booksFor = (ids) => Book.find({ id: { $in: ids } }).sort({ id: 1 });

export const getWishlist = asyncHandler(async (req, res) => {
  res.json(await booksFor(req.user.wishlist));
});

/** Replace the whole wishlist (used to merge a guest's local wishlist on login). */
export const replaceWishlist = asyncHandler(async (req, res) => {
  const ids = [...new Set((Array.isArray(req.body.ids) ? req.body.ids : []).map(Number).filter(Number.isInteger))];
  const valid = (await booksFor(ids)).map((b) => b.id);
  req.user.wishlist = valid;
  await req.user.save();
  res.json(await booksFor(valid));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const has = req.user.wishlist.includes(id);
  if (has) req.user.wishlist = req.user.wishlist.filter((x) => x !== id);
  else if (await Book.exists({ id })) req.user.wishlist.push(id);
  await req.user.save();
  res.json(await booksFor(req.user.wishlist));
});
