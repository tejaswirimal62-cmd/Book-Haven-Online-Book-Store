import env from "../config/env.js";

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || "Something went wrong.";

  if (err.code === 11000) {
    status = 409;
    message = "That value is already in use.";
  } else if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(" ");
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid identifier.";
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 && env.isProd ? "Something went wrong." : message });
}
