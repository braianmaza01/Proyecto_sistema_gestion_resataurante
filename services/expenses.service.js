const Expense = require('../models/Expense');
const { logAction } = require('./audit.service');

async function getExpenses() {
  return Expense.find().sort({ createdAt: -1 });
}

async function createExpense(data, userId = null) {
  const { detalle, monto } = data;

  if (!detalle || !String(detalle).trim()) throw new Error('El detalle es obligatorio');
  if (monto === undefined || monto === null || Number(monto) <= 0) throw new Error('El monto debe ser mayor a 0');

  const expense = new Expense({
    detalle: String(detalle).trim(),
    monto: Number(monto)
  });

  await expense.save();

  await logAction({
    userId,
    action: 'CREATE_EXPENSE',
    entity: 'Expense',
    entityId: expense._id,
    detail: `Gasto registrado: ${expense.detalle} - $${expense.monto}`
  });

  return expense;
}

async function deleteExpense(id, userId = null) {
  const expense = await Expense.findByIdAndDelete(id);
  if (!expense) return null;

  await logAction({
    userId,
    action: 'DELETE_EXPENSE',
    entity: 'Expense',
    entityId: id,
    detail: `Gasto eliminado: ${expense.detalle} - $${expense.monto}`
  });

  return expense;
}

module.exports = {
  getExpenses,
  createExpense,
  deleteExpense
};