const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  descripcion: { type: String, required: true, trim: true },
  precio: { type: Number, required: true, min: 0 },
  categoria: { 
    type: String, 
    required: true, 
    enum: ['Entradas', 'Platos Principales', 'Bebidas', 'Postres']
  },
  stock: { type: Number, required: true, min: 0, default: 0 },
  imagen: { type: String, default: '' },
  disponible: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MenuItem', menuItemSchema);