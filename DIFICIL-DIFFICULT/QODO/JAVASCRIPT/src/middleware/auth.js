export function requireAuth(req, res, next) {
  if (!req.signedCookies || !req.signedCookies.sid) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const session = JSON.parse(req.signedCookies.sid);
    req.user = session.user;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role !== role) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}
