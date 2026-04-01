const jwt = require("jsonwebtoken");
const { User } = require("../models");

/**
 * Verify JWT and attach user to req.user.
 * Mirrors Laravel's auth:api middleware.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthenticated." });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res
          .status(401)
          .json({ success: false, message: "Token has expired." });
      }
      return res
        .status(401)
        .json({ success: false, message: "Invalid token." });
    }

    const user = await User.findByPk(decoded.sub, {
      attributes: { exclude: ["password", "otp"] },
    });

    if (!user || user.deleted_at) {
      return res
        .status(401)
        .json({ success: false, message: "User not found." });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated. Contact admin.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
