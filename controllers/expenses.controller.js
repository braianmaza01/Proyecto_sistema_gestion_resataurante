const expensesService = require('../services/expenses.service');

async function getExpenses(req, res) {
  try {
    const expenses = await expensesService.getExpenses();
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function createExpense(req, res) {
  try {
    const userId = req.user?.id;
    const expense = await expensesService.createExpense(req.body, userId);
    res.status(201).json(expense);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function deleteExpense(req, res) {
  try {
    const userId = req.user?.id;
    const result = await expensesService.deleteExpense(req.params.id, userId);
    if (!result) return res.status(404).json({ error: 'Gasto no encontrado' });
    res.json({ message: 'Gasto eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getExpensesToday(req, res) {
  try {
    const data = await expensesService.getExpensesToday();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function closePeriod(req, res) {
  try {
    const userId = req.user?.id;
    const { observaciones = '' } = req.body;
    const period = await expensesService.closePeriod(observaciones, userId);
    res.status(201).json({ message: 'Período cerrado correctamente', period });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

module.exports = {
  getExpenses,
  createExpense,
  deleteExpense,
  getExpensesToday,
  closePeriod
};