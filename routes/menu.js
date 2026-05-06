// routes/users.js
const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const requireRole = require('../middleware/requireRole');

// Rutas públicas
router.post('/login', usersController.login);

router.post(
  '/',
  validate(['nombre', 'usuario', 'password']), // solo nombre, usuario, password obligatorios
  usersController.createUser
);

// Rutas protegidas
router.get('/', auth, usersController.getUsers);
router.get('/:id', auth, usersController.getUserById);

router.put(
  '/:id',
  auth,
  requireRole('admin'), // solo admin puede actualizar
  usersController.updateUser
);

router.delete('/:id', auth, usersController.deleteUser);

module.exports = router;