const menuService = require('../services/menu.service');

async function getMenuItems(req, res) {
  try {
    const items = await menuService.getMenuItems();
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getMenuItemById(req, res) {
  try {
    const item = await menuService.getMenuItemById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function createMenuItem(req, res) {
  try {
    const item = await menuService.createMenuItem(req.body);
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function updateMenuItem(req, res) {
  try {
    const item = await menuService.updateMenuItem(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function deleteMenuItem(req, res) {
  try {
    const result = await menuService.deleteMenuItem(req.params.id);
    if (!result) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function updateAvailability(req, res) {
  try {
    const item = await menuService.updateAvailability(req.params.id, req.body.disponible);
    if (!item) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

module.exports = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  updateAvailability
};