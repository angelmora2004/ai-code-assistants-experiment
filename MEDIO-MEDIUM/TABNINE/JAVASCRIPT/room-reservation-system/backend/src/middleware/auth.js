
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

// Declarar todas las funciones primero
const authenticate = async (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  req.user = {
    id: req.session.userId,
    role: req.session.userRole
  };

  next();
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.userId) {
      throw new UnauthorizedError('Authentication required');
    }
    
    if (!roles.includes(req.session.userRole)) {
      throw new ForbiddenError('Insufficient permissions');
    }
    
    next();
  };
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Acceso denegado. Se requieren permisos de administrador' });
  }
  next();
};

// Exportar todas las funciones al final
module.exports = {
  authenticate,
  requireRole,
  requireAdmin
};