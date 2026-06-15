const express = require('express');
const router = express.Router();
const expensesController = require('../controllers/expenses.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

// Todos los usuarios logueados pueden ver los gastos
router.get('/', auth, expensesController.getExpenses);

// Solo admin puede crear y eliminar gastos
router.post('/', auth, requireRole('admin'), expensesController.createExpense);
router.delete('/:id', auth, requireRole('admin'), expensesController.deleteExpense);

module.exports = router;