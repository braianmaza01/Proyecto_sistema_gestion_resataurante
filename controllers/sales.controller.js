const salesService = require('../services/sales.service');

async function getSales(req, res) {
  try {
    const sales = await salesService.getSales();
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getSalesByDate(req, res) {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'Debés enviar una fecha' });

    const sales = await salesService.getSalesByDate(date);
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getSalesSummary(req, res) {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'Debés enviar una fecha' });

    const summary = await salesService.getSalesSummary(date);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function registerSale(req, res) {
  try {
    const sale = await salesService.registerSale(req.body);
    res.status(201).json(sale);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

module.exports = {
  getSales,
  getSalesByDate,
  getSalesSummary,
  registerSale
};