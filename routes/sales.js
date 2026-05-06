const express = require('express');
const router = express.Router();
const salesController = require('../controllers/sales.controller');

router.get('/', salesController.getSales);
router.get('/by-date', salesController.getSalesByDate);
router.get('/summary', salesController.getSalesSummary);
router.post('/', salesController.registerSale);

module.exports = router;