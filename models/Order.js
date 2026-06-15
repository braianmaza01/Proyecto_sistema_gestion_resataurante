const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  precio: {
    type: Number,
    required: true,
    min: 0
  },
  cantidad: {
    type: Number,
    required: true,
    min: 1
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  numeroPedido: {
    type: Number,
    unique: true
  },
  tipoPedido: {
    type: String,
    enum: ['retira', 'delivery'], // ✅ Eliminamos 'local'
    default: 'retira',            // ✅ Nuevo default
    required: true
  },
  deliveryPerson: {
    type: String,
    default: ''
  },
  deliveryFee: {
    type: Number,
    default: 0,
    min: 0
  },
  paidToDelivery: {
    type: Boolean,
    default: false
  },
  pagado: {
    type: Boolean,
    default: false
  },
  metodoPago: {
    type: String,
    enum: ['efectivo', 'transferencia', 'tarjeta', 'delivery'],
    default: 'efectivo'
  },
  customerName: {
    type: String,
    default: ''
  },
  customerPhone: {
    type: String,
    default: ''
  },
  items: {
    type: [orderItemSchema],
    required: true,
    validate: v => v.length > 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  nota: {
    type: String,
    default: '',
    trim: true
  },
  estado: {
    type: String,
    enum: ['Pendiente', 'En preparación', 'Listo', 'Entregado', 'Cancelado'],
    default: 'Pendiente'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Order', orderSchema);