// routes/orders.js
const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/orders.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// Todos los usuarios logueados pueden ver pedidos
router.get('/', auth, ordersController.getOrders);
router.get('/report/cierre', auth, ordersController.getCloseReport);
router.get('/:id', auth, ordersController.getOrderById);

// Todos los usuarios logueados pueden crear pedido
router.post('/', auth, ordersController.createOrder);

// Solo admin puede cerrar el día y borrar pedidos
router.post('/close-day', auth, requireRole('admin'), ordersController.closeDay);
router.delete('/close-day', auth, requireRole('admin'), ordersController.deleteClosedOrders);

// Cambiar estado y pago: solo admin (puedes abrirlo a caja si quieres)
router.put('/:id/estado', auth, requireRole('admin'), ordersController.updateOrderStatus);
router.put('/:id/pago', auth, requireRole('admin'), ordersController.updateOrderPayment);

module.exports = router;