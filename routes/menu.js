// routes/menu.js
const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menu.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// Todos los usuarios logueados pueden ver el menú
router.get('/', auth, menuController.getMenuItems);
router.get('/:id', auth, menuController.getMenuItemById);

// Solo admin puede crear, editar, cambiar disponibilidad o borrar
router.post('/', auth, requireRole('admin'), menuController.createMenuItem);
router.put('/:id', auth, requireRole('admin'), menuController.updateMenuItem);
router.patch('/:id/disponible', auth, requireRole('admin'), menuController.updateAvailability);
router.delete('/:id', auth, requireRole('admin'), menuController.deleteMenuItem);

module.exports = router;