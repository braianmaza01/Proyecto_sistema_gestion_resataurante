// routes/sales.js
const express = require('express');
const router = express.Router();
const salesController = require('../controllers/sales.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// Todos los usuarios logueados pueden ver ventas y resúmenes
router.get('/', auth, salesController.getSales);
router.get('/by-date', auth, salesController.getSalesByDate);
router.get('/summary', auth, salesController.getSalesSummary);

// Solo admin puede registrar venta directamente
router.post('/', auth, requireRole('admin'), salesController.registerSale);

module.exports = router;