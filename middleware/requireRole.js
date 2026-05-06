// middleware/requireRole.js
function requireRole(...roles) {
  return (req, res, next) => {
    const userRole = req.user?.rol;
    if (!userRole || !roles.includes(userRole)) {
      return res.status(403).json({ error: 'No tenés permiso para realizar esta acción' });
    }
    next();
  };
}

module.exports = requireRole;