/**
 * Middleware to check if user is authenticated
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

/**
 * Middleware to check if user has admin role
 */
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  if (req.session.userRole !== "ADMIN") {
    return res.status(403).json({ error: "Admin access required" });
  }

  next();
}

/**
 * Middleware to attach user info to request
 */
function attachUser(req, res, next) {
  if (req.session && req.session.userId) {
    req.user = {
      id: req.session.userId,
      email: req.session.userEmail,
      role: req.session.userRole,
      name: req.session.userName,
    };
  }
  next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  attachUser,
};
