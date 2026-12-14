import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import env from "./config/env.js";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("trust proxy", 1); // behind nginx / a platform proxy in production
// CSP off: the site loads book covers / Google Maps from other origins and gateways post forms cross-site.
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: [env.frontendUrl, env.backendUrl], credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" })); // ConnectIPS may POST back form data
if (!env.isProd) app.use(morgan("dev"));

app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
app.use("/api", routes);
app.use("/api", notFound);

// Optional single-server deploy: serve the built React app from ../frontend/dist
const dist = path.resolve(__dirname, "../../frontend/dist");
if (env.isProd && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use(errorHandler);
export default app;
