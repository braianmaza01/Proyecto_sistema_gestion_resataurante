// middleware/validate.js
function validate(fields = []) {
  return (req, res, next) => {
    const missing = fields.filter((field) => {
      const value = req.body[field];
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      return res.status(400).json({
        error: `Faltan campos requeridos: ${missing.join(', ')}`,
      });
    }

    next();
  };
}

module.exports = validate;