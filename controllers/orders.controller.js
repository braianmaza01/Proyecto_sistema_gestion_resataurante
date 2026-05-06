const orderService = require('../services/order.service');

async function getOrders(req, res) {
  try {
    const orders = await orderService.getOrders();
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getOrderById(req, res) {
  try {
    const order = await orderService.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getCloseReport(req, res) {
  try {
    const report = await orderService.getCloseReport();
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function createOrder(req, res) {
  try {
    const result = await orderService.createOrder(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body.estado);
    res.json(order);
  } catch (error) {
    const code = error.message === 'Pedido no encontrado' ? 404 : 400;
    res.status(code).json({ error: error.message });
  }
}

async function updateOrderPayment(req, res) {
  try {
    const order = await orderService.updateOrderPayment(req.params.id, req.body);
    res.json(order);
  } catch (error) {
    const code = error.message === 'Pedido no encontrado' ? 404 : 400;
    res.status(code).json({ error: error.message });
  }
}

async function closeDay(req, res) {
  try {
    const cierre = await orderService.closeDay(req.body);
    res.status(201).json({ message: 'Cierre guardado correctamente', cierre });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function deleteClosedOrders(req, res) {
  try {
    const result = await orderService.deleteClosedOrders();
    res.json({ message: 'Pedidos eliminados correctamente', deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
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