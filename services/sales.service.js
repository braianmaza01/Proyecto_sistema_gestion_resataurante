const Sale = require('../models/Sale');
const Order = require('../models/Order');
const { logAction } = require('./audit.service');

async function getSales() {
  return Sale.find().sort({ createdAt: -1 });
}

async function getSalesByDate(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return Sale.find({
    createdAt: { $gte: start, $lte: end }
  }).sort({ createdAt: -1 });
}

async function getSalesSummary(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const sales = await Sale.find({ createdAt: { $gte: start, $lte: end } });

  const totalVentas = sales.reduce((acc, sale) => acc + Number(sale.total || 0), 0);
  const cantidadVentas = sales.length;

  return {
    fecha: date,
    cantidadVentas,
    totalVentas
  };
}

async function registerSale(data, userId = null) {
  const { orderId, total, metodoPago, observaciones = '' } = data;

  if (!orderId) throw new Error('orderId es obligatorio');
  if (total === undefined || total === null || Number(total) < 0) throw new Error('El total es inválido');
  if (!['efectivo', 'transferencia', 'tarjeta', 'delivery'].includes(metodoPago)) {
    throw new Error('Método de pago inválido');
  }

  const order = await Order.findById(orderId);
  if (!order) throw new Error('Pedido no encontrado');

  const sale = new Sale({
    orderId,
    total: Number(total),
    metodoPago,
    observaciones,
    fecha: new Date()
  });

  await sale.save();

  await logAction({
    userId,
    action: 'REGISTER_SALE',
    entity: 'Sale',
    entityId: sale._id,
    detail: `Venta registrada para pedido ${orderId}`
  });

  return sale;
}

module.exports = {
  getSales,
  getSalesByDate,
  getSalesSummary,
  registerSale
};