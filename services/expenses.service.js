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

const ExpensePeriod = require('../models/ExpensePeriod');

async function getExpensesToday() {
  const now = new Date();
  const start = new Date(Date.UTC(
    now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0
  ));
  const end = new Date(Date.UTC(
    now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999
  ));

  const gastos = await Expense.find({ createdAt: { $gte: start, $lte: end } });
  const total = gastos.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  return { gastos, total };
}

async function closePeriod(observaciones = '', userId = null) {
  const gastos = await Expense.find().sort({ createdAt: 1 });
  if (gastos.length === 0) throw new Error('No hay gastos para cerrar');

  const totalGastos = gastos.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  const fechaInicio = gastos[0].createdAt;

  const period = new ExpensePeriod({
    fechaInicio,
    fechaCierre: new Date(),
    totalGastos,
    observaciones,
    gastos: gastos.map(g => ({
      detalle: g.detalle,
      monto: g.monto,
      fecha: g.createdAt
    }))
  });

  await period.save();
  await Expense.deleteMany({});

  await logAction({
    userId,
    action: 'CLOSE_EXPENSE_PERIOD',
    entity: 'ExpensePeriod',
    entityId: period._id,
    detail: `Período cerrado con ${gastos.length} gastos, total $${totalGastos}`
  });

  return period;
}

module.exports = {
  getExpenses,
  createExpense,
  deleteExpense,
  getExpensesToday,
  closePeriod
};