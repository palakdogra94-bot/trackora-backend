require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

const { sequelize } = require("./models");
const routes = require("./routes");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./config/logger");

const app = express();

// ── Trust proxy (for rate limiting behind nginx/load balancer) ────────────────
app.set("trust proxy", 1);

// ── CORS ───────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// ── Body Parsers ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── HTTP Logging ───────────────────────────────────────────────────────────────
if (process.env.APP_ENV !== "test") {
  app.use(
    morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }),
  );
}

// ── Rate Limiting ──────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_PER_MINUTE || "60"),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});
app.use("/api", limiter);

// ── Static File Serving (uploads) ─────────────────────────────────────────────
const storagePath = process.env.STORAGE_PATH || "./storage/app/public";
app.use("/storage", express.static(path.resolve(storagePath)));

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use("/api", routes);

// ── Health Check ───────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "trackOra API is running",
    version: "1.0.0",
  });
});

// ── 404 ────────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// ── Global Error Handler ───────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────────────────────────
const PORT = process.env.PORT || process.env.APP_PORT || 8000;

(async () => {
  try {
    await sequelize.authenticate();
    logger.info("Database connection established.");
    app.listen(PORT, () => {
      logger.info(`trackOra API running on port ${PORT}`);
    });
  } catch (err) {
    logger.error("Unable to connect to the database:", err);
    process.exit(1);
  }
})();

module.exports = app;
