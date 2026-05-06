const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/orders.controller');

router.get('/', ordersController.getOrders);
router.get('/report/cierre', ordersController.getCloseReport);
router.post('/close-day', ordersController.closeDay);
router.delete('/close-day', ordersController.deleteClosedOrders);
router.get('/:id', ordersController.getOrderById);
router.post('/', ordersController.createOrder);
router.put('/:id/estado', ordersController.updateOrderStatus);
router.put('/:id/pago', ordersController.updateOrderPayment);

module.exports = router;