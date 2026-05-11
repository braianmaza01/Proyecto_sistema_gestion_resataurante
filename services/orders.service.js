const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const CashClosing = require('../models/CashClosing');
const { logAction } = require('./audit.service');


async function getOrders(filters = {}) {
  try {
    const query = Order.find(filters).sort({ createdAt: -1 });
    return await query.exec();
  } catch (error) {
    throw new Error('Error al traer pedidos');
  }
}

// ✅ 2. getOrderById
async function getOrderById(id) {
  return Order.findById(id);
}

// ✅ 3. getCloseReport (ya está bien)
async function getCloseReport() {
  const pedidos = await Order.find();

  const totalVentas = pedidos.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalDelivery = pedidos
    .filter(o => o.tipoPedido === 'delivery')
    .reduce((acc, o) => acc + Number(o.deliveryFee || 0), 0);
  const pedidosTotales = pedidos.length;
  const pedidosPagados = pedidos.filter(o => o.pagado).length;
  const pedidosPendientes = pedidos.filter(o => !o.pagado).length;
  const pedidosCancelados = pedidos.filter(o => o.estado === 'Cancelado').length;

  return { totalVentas, totalDelivery, pedidosTotales, pedidosPagados, pedidosPendientes, pedidosCancelados };
}

// ✅ 4. createOrder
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
    customerPhone = ''
  } = data;

  if (!items || !Array.isArray(items) || items.length === 0) throw new Error('El pedido debe tener items');
  if (!['local', 'retira', 'delivery'].includes(tipoPedido)) throw new Error('Tipo de pedido inválido');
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

// ✅ 5. updateOrderStatus
async function updateOrderStatus(id, estado, userId = null) {
  if (!['Pendiente', 'En preparación', 'Listo', 'Entregado', 'Cancelado'].includes(estado)) throw new Error('Estado inválido');

  const currentOrder = await Order.findById(id);
  if (!currentOrder) throw new Error('Pedido no encontrado');
  if (estado === 'Listo' && !currentOrder.pagado) throw new Error('No podés marcar como Listo un pedido que no está pagado');

  const updated = await Order.findByIdAndUpdate(id, { estado }, { new: true, runValidators: true });

  await logAction({
    userId,
    action: 'UPDATE_ORDER_STATUS',
    entity: 'Order',
    entityId: id,
    detail: `Estado cambiado a ${estado}`
  });

  return updated;
}

// ✅ 6. updateOrderPayment
async function updateOrderPayment(id, body, userId = null) {
  const { pagado, metodoPago } = body;

  if (typeof pagado !== 'boolean') throw new Error('pagado debe ser boolean');
  if (metodoPago && !['efectivo', 'transferencia', 'tarjeta', 'delivery'].includes(metodoPago))
    throw new Error('Método de pago inválido');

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

// ✅ 7. closeDay
async function closeDay(data, userId = null) {
  const { turno = 'dia', observaciones = '' } = data;
  const report = await getCloseReport();

  const cierre = new CashClosing({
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

// ✅ 8. deleteClosedOrders (no borrar todos los pedidos, solo los cerrados / óptico)

// Si querés borrar solo los pedidos de cierres cerrados, adaptalo según tu modelo de CashClosing.
// Por ahora, una versión “limitada” que no borra todos:
async function deleteClosedOrders(userId = null) {
  // Ejemplo: solo borrar pedidos con estado cerrado o similar
  const result = await Order.deleteMany({ estado: 'Cancelado' }); 

  await logAction({
    userId,
    action: 'DELETE_ORDERS',
    entity: 'Order',
    entityId: null,
    detail: `Pedidos eliminados: ${result.deletedCount}`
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