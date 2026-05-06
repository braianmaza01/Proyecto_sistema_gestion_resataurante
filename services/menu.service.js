const MenuItem = require('../models/MenuItem');
const { logAction } = require('./audit.service');

async function getMenuItems() {
  return MenuItem.find().sort({ createdAt: -1 });
}

async function getMenuItemById(id) {
  return MenuItem.findById(id);
}

async function createMenuItem(data, userId = null) {
  const {
    nombre,
    descripcion,
    precio,
    categoria,
    stock = 0,
    imagen = '',
    disponible = true
  } = data;

  if (!nombre || !String(nombre).trim()) throw new Error('El nombre es obligatorio');
  if (!descripcion || !String(descripcion).trim()) throw new Error('La descripción es obligatoria');
  if (precio === undefined || precio === null || Number(precio) < 0) throw new Error('El precio es inválido');
  if (!['Entradas', 'Platos Principales', 'Bebidas', 'Postres'].includes(categoria)) {
    throw new Error('La categoría es inválida');
  }

  const item = new MenuItem({
    nombre: String(nombre).trim(),
    descripcion: String(descripcion).trim(),
    precio: Number(precio),
    categoria,
    stock: Number(stock) || 0,
    imagen: String(imagen).trim(),
    disponible: Boolean(disponible)
  });

  await item.save();

  await logAction({
    userId,
    action: 'CREATE_MENU_ITEM',
    entity: 'MenuItem',
    entityId: item._id,
    detail: `Producto creado: ${item.nombre}`
  });

  return item;
}

async function updateMenuItem(id, data, userId = null) {
  const update = {};

  if (data.nombre !== undefined) update.nombre = String(data.nombre).trim();
  if (data.descripcion !== undefined) update.descripcion = String(data.descripcion).trim();
  if (data.precio !== undefined) update.precio = Number(data.precio);
  if (data.categoria !== undefined) {
    if (!['Entradas', 'Platos Principales', 'Bebidas', 'Postres'].includes(data.categoria)) {
      throw new Error('La categoría es inválida');
    }
    update.categoria = data.categoria;
  }
  if (data.stock !== undefined) update.stock = Number(data.stock);
  if (data.imagen !== undefined) update.imagen = String(data.imagen).trim();
  if (data.disponible !== undefined) update.disponible = Boolean(data.disponible);

  const item = await MenuItem.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!item) return null;

  await logAction({
    userId,
    action: 'UPDATE_MENU_ITEM',
    entity: 'MenuItem',
    entityId: id,
    detail: `Producto actualizado: ${item.nombre}`
  });

  return item;
}

async function deleteMenuItem(id, userId = null) {
  const item = await MenuItem.findByIdAndDelete(id);
  if (!item) return null;

  await logAction({
    userId,
    action: 'DELETE_MENU_ITEM',
    entity: 'MenuItem',
    entityId: id,
    detail: `Producto eliminado: ${item.nombre}`
  });

  return item;
}

async function updateAvailability(id, disponible, userId = null) {
  const item = await MenuItem.findByIdAndUpdate(
    id,
    { disponible: Boolean(disponible) },
    { new: true, runValidators: true }
  );

  if (!item) return null;

  await logAction({
    userId,
    action: 'UPDATE_MENU_AVAILABILITY',
    entity: 'MenuItem',
    entityId: id,
    detail: `Disponibilidad cambiada a ${Boolean(disponible)}`
  });

  return item;
}

module.exports = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  updateAvailability
};