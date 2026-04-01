const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Company, ActivityLog } = require("../models");
const { success, error } = require("../helpers/response");

const TTL_MINUTES = parseInt(process.env.JWT_TTL || "1440");

const generateToken = (user) =>
  jwt.sign(
    { sub: user.id, company_id: user.company_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: TTL_MINUTES * 60 },
  );

// ── POST /api/auth/register ────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const {
      company_name,
      name,
      email,
      phone,
      password,
      password_confirmation,
    } = req.body;

    const errs = {};
    if (!company_name)
      errs.company_name = ["The company name field is required."];
    if (!name) errs.name = ["The name field is required."];
    if (!email) errs.email = ["The email field is required."];
    if (!password) errs.password = ["The password field is required."];
    if (password && password.length < 8)
      errs.password = ["Password must be at least 8 characters."];
    if (password !== password_confirmation)
      errs.password = ["Passwords do not match."];

    if (Object.keys(errs).length > 0)
      return error(res, "Validation failed", 422, errs);

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser)
      return error(res, "Validation failed", 422, {
        email: ["The email has already been taken."],
      });

    const slug =
      company_name.toLowerCase().replace(/\s+/g, "-") +
      "-" +
      Math.random().toString(36).slice(2, 7);

    const company = await Company.create({
      name: company_name,
      slug,
      email,
      phone,
      plan: "starter",
      is_active: true,
      trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      company_id: company.id,
      name,
      email,
      phone,
      password: hashed,
      role: "super_admin",
      is_active: true,
    });

    const token = generateToken(user);
    const userOut = user.toJSON();
    delete userOut.password;
    delete userOut.otp;

    return success(
      res,
      {
        user: userOut,
        company,
        token,
        token_type: "bearer",
        expires_in: TTL_MINUTES * 60,
      },
      "Registration successful",
      201,
    );
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/login ───────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const errs = {};
    if (!email) errs.email = ["The email field is required."];
    if (!password) errs.password = ["The password field is required."];
    if (Object.keys(errs).length > 0)
      return error(res, "Validation failed", 422, errs);

    const user = await User.findOne({
      where: { email },
      include: [{ association: "company" }],
    });

    if (user && user.locked_until && new Date(user.locked_until) > new Date()) {
      return error(res, "Account temporarily locked. Try again later.", 423);
    }

    if (!user || !(await bcrypt.compare(password, user.password))) {
      if (user) {
        const maxAttempts = parseInt(process.env.MAX_LOGIN_ATTEMPTS || "5");
        const attempts = (user.login_attempts || 0) + 1;
        const update = { login_attempts: attempts };
        if (attempts >= maxAttempts) {
          const lockMins = parseInt(process.env.LOGIN_LOCKOUT_MINUTES || "15");
          update.locked_until = new Date(Date.now() + lockMins * 60 * 1000);
        }
        await user.update(update);
      }
      return error(res, "Invalid credentials", 401);
    }

    if (!user.is_active)
      return error(res, "Account is deactivated. Contact admin.", 403);

    await user.update({ login_attempts: 0, locked_until: null });

    await ActivityLog.create({
      company_id: user.company_id,
      user_id: user.id,
      action: "login",
      ip_address: req.ip,
      user_agent: req.get("user-agent"),
    });

    const token = generateToken(user);
    const userOut = user.toJSON();
    delete userOut.password;
    delete userOut.otp;

    return success(
      res,
      {
        user: userOut,
        token,
        token_type: "bearer",
        expires_in: TTL_MINUTES * 60,
      },
      "Login successful",
    );
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/logout ──────────────────────────────────────────────────────
const logout = async (req, res) => {
  // JWT is stateless; client should discard the token.
  return success(res, null, "Logged out successfully");
};

// ── POST /api/auth/refresh ─────────────────────────────────────────────────────
const refresh = async (req, res, next) => {
  try {
    const token = generateToken(req.user);
    return success(
      res,
      { token, token_type: "bearer", expires_in: TTL_MINUTES * 60 },
      "Token refreshed",
    );
  } catch (err) {
    next(err);
  }
};

// ── GET /api/auth/me ───────────────────────────────────────────────────────────
const me = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ association: "company" }],
      attributes: { exclude: ["password", "otp"] },
    });
    return success(res, user);
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/forgot-password ───────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email)
      return error(res, "Validation failed", 422, {
        email: ["The email field is required."],
      });

    const user = await User.findOne({ where: { email } });
    if (!user)
      return error(res, "Validation failed", 422, {
        email: ["No account found with this email."],
      });

    const otp = String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
    const otpHash = await bcrypt.hash(otp, 10);
    await user.update({
      otp: otpHash,
      otp_expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });

    // In production: await sendMail(user.email, 'OTP', `Your OTP is: ${otp}`)
    // For dev, log it:
    console.log(`[DEV] OTP for ${email}: ${otp}`);

    return success(res, null, "OTP sent to your email address");
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/verify-otp ─────────────────────────────────────────────────
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp, password, password_confirmation } = req.body;
    const errs = {};
    if (!email) errs.email = ["Required"];
    if (!otp) errs.otp = ["Required"];
    if (!password) errs.password = ["Required"];
    if (password !== password_confirmation)
      errs.password = ["Passwords do not match."];
    if (Object.keys(errs).length > 0)
      return error(res, "Validation failed", 422, errs);

    const user = await User.findOne({ where: { email } });
    if (!user || !user.otp) return error(res, "Invalid or expired OTP", 422);
    if (new Date(user.otp_expires_at) < new Date())
      return error(res, "OTP has expired", 422);
    if (!(await bcrypt.compare(otp, user.otp)))
      return error(res, "Invalid OTP", 422);

    const hashed = await bcrypt.hash(password, 12);
    await user.update({ password: hashed, otp: null, otp_expires_at: null });

    return success(res, null, "Password reset successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  refresh,
  me,
  forgotPassword,
  verifyOtp,
};
