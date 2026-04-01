/**
 * Role-based access control middleware.
 * Usage: role('admin', 'super_admin')
 * Mirrors Laravel's role middleware.
 */
const role =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthenticated." });
    }

    const flatRoles = roles.flat();
    if (!flatRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }

    next();
  };

/**
 * Check if user is admin-level (super_admin or admin)
 */
const isAdmin = (req, res, next) => {
  if (!req.user || !["super_admin", "admin"].includes(req.user.role)) {
    return res
      .status(403)
      .json({ success: false, message: "Admin access required." });
  }
  next();
};

module.exports = { role, requireRole: role, isAdmin };
