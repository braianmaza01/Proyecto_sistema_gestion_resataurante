// routes/users.js
const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// Rutas públicas
router.post('/login', usersController.login);

// Crear usuario solo para admin
router.post('/', auth, requireRole('admin'), usersController.createUser);

// Rutas protegidas
router.get('/', auth, usersController.getUsers);
router.get('/:id', auth, usersController.getUserById);
router.put('/:id', auth, requireRole('admin'), usersController.updateUser);
router.delete('/:id', auth, requireRole('admin'), usersController.deleteUser);

module.exports = router;