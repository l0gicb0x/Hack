export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Flatten if passed as array e.g. authorizeRoles(['admin', 'coordinator'])
    const rolesList = Array.isArray(allowedRoles[0]) ? allowedRoles[0] : allowedRoles;

    if (!rolesList.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
      });
    }

    next();
  };
};
