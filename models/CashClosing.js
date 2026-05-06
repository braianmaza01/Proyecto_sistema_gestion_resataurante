const mongoose = require('mongoose');

const cashClosingSchema = new mongoose.Schema({
  fecha: {
    type: Date,
    default: Date.now
  },
  turno: {
    type: String,
    enum: ['mañana', 'tarde', 'noche', 'dia'],
    default: 'dia'
  },
  totalVentas: {
    type: Number,
    default: 0,
    min: 0
  },
  totalDelivery: {
    type: Number,
    default: 0,
    min: 0
  },
  pedidosTotales: {
    type: Number,
    default: 0,
    min: 0
  },
  pedidosPagados: {
    type: Number,
    default: 0,
    min: 0
  },
  pedidosPendientes: {
    type: Number,
    default: 0,
    min: 0
  },
  observaciones: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('CashClosing', cashClosingSchema);