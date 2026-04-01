/**
 * Tenant middleware — ensures the authenticated user has a valid company_id.
 * Mirrors Laravel's tenant middleware.
 */
const tenant = (req, res, next) => {
  if (!req.user || !req.user.company_id) {
    return res.status(403).json({
      success: false,
      message: "No company associated with this account.",
    });
  }
  next();
};

module.exports = { checkTenant: tenant, tenant };
