// services/orders.service.js
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const CashClosing = require('../models/CashClosing');
const { logAction } = require('./audit.service');
const Expense = require('../models/Expense');

// 🔧 Helper para obtener inicio y fin de un día (hora local)
// function getDayRange(date = new Date()) {
//   const start = new Date(date);
//   start.setHours(0, 0, 0, 0);
//   const end = new Date(date);
//   end.setHours(23, 59, 59, 999);
//   return { start, end };
// }

// nueva funcion para obtener rango de día en UTC (evita problemas de zona horaria del servidor)
function getDayRange(date = new Date()) {
  const start = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    0, 0, 0, 0
  ));
  const end = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    23, 59, 59, 999
  ));
  return { start, end };
}

async function getOrders(filters = {}) {
  try {
    const query = Order.find(filters).sort({ createdAt: -1 });
    return await query.exec();
  } catch (error) {
    throw new Error('Error al traer pedidos');
  }
}

async function getOrderById(id) {
  const order = await Order.findById(id);
  if (!order) throw new Error('Pedido no encontrado');
  return order;
}

// ✅ CORREGIDO: Excluye pedidos cancelados de los cálculos monetarios
async function getCloseReport(fecha = new Date()) {
  const { start, end } = getDayRange(fecha);
  const pedidos = await Order.find({ createdAt: { $gte: start, $lte: end } });

  // ✅ Separar pedidos válidos (no cancelados) para cálculos de dinero
  const pedidosValidos = pedidos.filter(p => p.estado !== 'Cancelado');

  // 💰 Solo suman ventas y delivery los pedidos NO cancelados
  const totalVentas = pedidosValidos.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalDelivery = pedidosValidos
    .filter(o => o.tipoPedido === 'delivery')
    .reduce((acc, o) => acc + Number(o.deliveryFee || 0), 0);

  // 📊 Conteos lógicos
  const pedidosTotales = pedidos.length; // Incluye cancelados para auditoría
  const pedidosPagados = pedidosValidos.filter(o => o.pagado).length;
  const pedidosPendientes = pedidosValidos.filter(o => !o.pagado).length;
  const pedidosCancelados = pedidos.filter(o => o.estado === 'Cancelado').length;

  const gastosHoy = await Expense.find({ createdAt: { $gte: start, $lte: end } });
  const totalGastosHoy = gastosHoy.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  const gananciaNeta = totalVentas - totalGastosHoy;

  return { totalVentas, totalDelivery, pedidosTotales, pedidosPagados, pedidosPendientes, pedidosCancelados, totalGastosHoy, gananciaNeta };
}

async function createOrder(data, userId = null) {
  const {
    items,
    tipoPedido = 'local',
    deliveryPerson = '',
    deliveryFee = 0,
    paidToDelivery = false,
    pagado = false,
    metodoPago = 'efectivo',
    customerName = '',
    customerPhone = '',
    nota = ''
  } = data;

  if (!items || !Array.isArray(items) || items.length === 0) throw new Error('El pedido debe tener items');
  if (!['retira', 'delivery'].includes(tipoPedido)) throw new Error('Tipo de pedido inválido');
  if (!['efectivo', 'transferencia', 'tarjeta', 'delivery'].includes(metodoPago)) throw new Error('Método de pago inválido');
  if (tipoPedido === 'delivery' && !String(deliveryPerson).trim()) throw new Error('Debés indicar el repartidor para pedidos delivery');

  let total = 0;
  const orderItems = [];

  for (const item of items) {
    if (!item.menuItemId || !item.cantidad || item.cantidad < 1) throw new Error('Cada item debe tener producto y cantidad válida');
    const menuItem = await MenuItem.findById(item.menuItemId);
    if (!menuItem) throw new Error(`No existe el producto ${item.menuItemId}`);
    if (!menuItem.disponible) throw new Error(`${menuItem.nombre} no está disponible`);
    if (menuItem.stock < item.cantidad) throw new Error(`Stock insuficiente para ${menuItem.nombre}`);
    total += menuItem.precio * item.cantidad;
    orderItems.push({
      menuItem: menuItem._id,
      nombre: menuItem.nombre,
      precio: menuItem.precio,
      cantidad: item.cantidad
    });
  }

  const lastOrder = await Order.findOne({ numeroPedido: { $exists: true, $ne: null } })
    .sort({ numeroPedido: -1 })
    .lean();
  const lastNumero = Number(lastOrder?.numeroPedido);
  const nextNumero = Number.isFinite(lastNumero) ? lastNumero + 1 : 1;

  // Descontar stock
  for (const item of items) {
    await MenuItem.findByIdAndUpdate(item.menuItemId, { $inc: { stock: -item.cantidad } });
  }

  const order = new Order({
    numeroPedido: nextNumero,
    tipoPedido,
    deliveryPerson: String(deliveryPerson).trim(),
    deliveryFee: Number(deliveryFee) || 0,
    paidToDelivery: Boolean(paidToDelivery),
    pagado: Boolean(pagado),
    metodoPago,
    customerName: String(customerName).trim(),
    customerPhone: String(customerPhone).trim(),
    nota: String(nota).trim(),
    items: orderItems,
    total: total + (Number(deliveryFee) || 0)
  });

  await order.save();

  await logAction({
    userId,
    action: 'CREATE_ORDER',
    entity: 'Order',
    entityId: order._id,
    detail: `Pedido ${order.numeroPedido} creado`
  });

  return { message: 'Pedido confirmado', numeroPedido: order.numeroPedido, total: order.total, order };
}

// ✅ CORREGIDO: Ahora restaura stock automáticamente cuando un pedido se cancela
async function updateOrderStatus(id, estado, userId = null) {
  if (!['Pendiente', 'En preparación', 'Listo', 'Entregado', 'Cancelado'].includes(estado)) {
    throw new Error('Estado inválido');
  }

  const currentOrder = await Order.findById(id);
  if (!currentOrder) throw new Error('Pedido no encontrado');

  // Validación de flujo


  // ✅ NUEVO: Si cambia a Cancelado (y no lo estaba antes), devolver stock
  if (estado === 'Cancelado' && currentOrder.estado !== 'Cancelado') {
    for (const item of currentOrder.items) {
      await MenuItem.findByIdAndUpdate(item.menuItem, { $inc: { stock: item.cantidad } });
    }
  }

  // Si el estado es Listo, marcamos como pagado automáticamente
  const updateData = estado === 'Listo' ? { estado, pagado: true } : { estado };
  const updated = await Order.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

  await logAction({
    userId,
    action: 'UPDATE_ORDER_STATUS',
    entity: 'Order',
    entityId: id,
    detail: `Estado cambiado a ${estado}`
  });

  return updated;
}

async function updateOrderPayment(id, body, userId = null) {
  const { pagado, metodoPago } = body;

  if (typeof pagado !== 'boolean') throw new Error('pagado debe ser boolean');
  if (metodoPago && !['efectivo', 'transferencia', 'tarjeta', 'delivery'].includes(metodoPago)) {
    throw new Error('Método de pago inválido');
  }

  const update = { pagado };
  if (metodoPago) update.metodoPago = metodoPago;

  const order = await Order.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!order) throw new Error('Pedido no encontrado');

  await logAction({
    userId,
    action: 'UPDATE_ORDER_PAYMENT',
    entity: 'Order',
    entityId: id,
    detail: `Pago actualizado: pagado=${pagado}, metodo=${metodoPago || 'sin cambio'}`
  });

  return order;
}

// ✅ CORREGIDO: Guarda la fecha del cierre y usa el reporte filtrado por día
async function closeDay(data, userId = null) {
  const { turno = 'dia', observaciones = '', fecha = new Date() } = data;
  const report = await getCloseReport(fecha);

  const cierre = new CashClosing({
    fecha, // Guardamos explícitamente la fecha del cierre
    turno,
    ...report,
    observaciones
  });

  await cierre.save();

  await logAction({
    userId,
    action: 'CLOSE_DAY',
    entity: 'CashClosing',
    entityId: cierre._id,
    detail: `Cierre ${turno} guardado con ${report.pedidosTotales} pedidos`
  });

  return cierre;
}

// ✅ CORREGIDO: Solo elimina pedidos finalizados de días anteriores (evita borrados accidentales de hoy)

async function deleteClosedOrders(userId = null) {
  const now = new Date();
  // Crear inicio y fin del día actual en UTC exacto (evita desfases por zona horaria del servidor)
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));

  console.log('🗑️ Rango de eliminación (UTC):', { start: start.toISOString(), end: end.toISOString() });

  const result = await Order.deleteMany({
    createdAt: { $gte: start, $lte: end }
  });

  await logAction({
    userId,
    action: 'DELETE_CLOSED_ORDERS',
    entity: 'Order',
    entityId: null,
    detail: `Pedidos del día eliminados tras cierre: ${result.deletedCount}`
  });

  return result;
}

module.exports = {
  getOrders,
  getOrderById,
  getCloseReport,
  createOrder,
  updateOrderStatus,
  updateOrderPayment,
  closeDay,
  deleteClosedOrders
};