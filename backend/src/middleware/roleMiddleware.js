const VALID_ROLES = ["student", "company", "admin"];

export function authorize(...allowedRoles) {
  const validConfiguration =
    allowedRoles.length > 0 &&
    allowedRoles.every((role) => VALID_ROLES.includes(role));

  return function authorizeRole(req, res, next) {
    if (!validConfiguration) {
      return res.status(500).json({
        success: false,
        message: "Authorization is not properly configured.",
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this resource.",
      });
    }

    return next();
  };
}

export default authorize;
