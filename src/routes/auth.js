const express = require("express");
const router = express.Router();
const AuthController = require("../controllers/AuthController");
const { authenticate } = require("../middleware/auth");
const rateLimit = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: parseInt(process.env.LOGIN_LOCKOUT_MINUTES || "15") * 60 * 1000,
  max: parseInt(process.env.MAX_LOGIN_ATTEMPTS || "5"),
  message: {
    success: false,
    message: "Too many login attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public
router.post("/register", AuthController.register);
router.post("/login", authLimiter, AuthController.login);
router.post("/forgot-password", AuthController.forgotPassword);
router.post("/verify-otp", AuthController.verifyOtp);

// Protected
router.post("/logout", authenticate, AuthController.logout);
router.post("/refresh", authenticate, AuthController.refresh);
router.get("/me", authenticate, AuthController.me);

module.exports = router;
