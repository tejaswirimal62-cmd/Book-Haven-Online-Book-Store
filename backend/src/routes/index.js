import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect, adminOnly } from "../middleware/auth.js";
import * as auth from "../controllers/authController.js";
import * as books from "../controllers/bookController.js";
import * as wishlist from "../controllers/wishlistController.js";
import * as orders from "../controllers/orderController.js";
import * as payments from "../controllers/paymentController.js";
import * as contact from "../controllers/contactController.js";

const router = Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." } });
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many messages. Please try again later." } });

router.get("/health", (_req, res) => res.json({ ok: true }));

// auth
router.post("/auth/register", authLimiter, auth.register);
router.post("/auth/login", authLimiter, auth.login);
router.post("/auth/google", authLimiter, auth.google);
router.get("/auth/me", protect, auth.me);
router.put("/auth/me", protect, auth.updateProfile);
router.put("/auth/me/notifications", protect, auth.updateNotificationPreferences);
router.put("/auth/password", authLimiter, protect, auth.changePassword);

// books
router.get("/books", books.listBooks);
router.get("/books/:id", books.getBook);
router.post("/books", protect, adminOnly, books.createBook);
router.put("/books/:id", protect, adminOnly, books.updateBook);
router.delete("/books/:id", protect, adminOnly, books.deleteBook);

// wishlist
router.get("/wishlist", protect, wishlist.getWishlist);
router.put("/wishlist", protect, wishlist.replaceWishlist);
router.post("/wishlist/:id/toggle", protect, wishlist.toggleWishlist);

// orders
router.post("/orders", protect, orders.create);
router.get("/orders/mine", protect, orders.mine);
router.get("/orders/admin/all", protect, adminOnly, orders.adminList);
router.get("/orders/:orderNumber", protect, orders.getOne);
router.post("/orders/:orderNumber/pay", protect, orders.pay);
router.post("/orders/:orderNumber/bank-reference", protect, orders.bankReference);
router.post("/orders/:orderNumber/verify-bank", protect, adminOnly, orders.adminVerifyBank);
router.post("/orders/:orderNumber/verify-cod", protect, adminOnly, orders.adminVerifyCod);
router.patch("/orders/:orderNumber/status", protect, adminOnly, orders.adminSetStatus);
router.patch("/orders/:orderNumber/tracking", protect, adminOnly, orders.adminUpdateTracking);

router.get("/payments/methods", payments.methods);

// payment gateway return URLs (called by the customer's browser, no auth header available)
router.get("/payments/esewa/:ref/success", payments.esewaSuccess);
router.get("/payments/esewa/:ref/failure", payments.esewaFailure);
router.get("/payments/khalti/:ref/return", payments.khaltiReturn);
router.all("/payments/connectips/success", payments.connectipsSuccess);
router.all("/payments/connectips/failure", payments.connectipsFailure);

// contact form
router.post("/contact", contactLimiter, contact.sendMessage);
router.get("/contact", protect, adminOnly, contact.listMessages);

export default router;
