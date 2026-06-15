const mongoose = require('mongoose');

const expensePeriodSchema = new mongoose.Schema({
  fechaInicio: {
    type: Date,
    required: true
  },
  fechaCierre: {
    type: Date,
    default: Date.now
  },
  totalGastos: {
    type: Number,
    required: true,
    min: 0
  },
  gastos: [
    {
      detalle: { type: String, trim: true },
      monto: { type: Number, min: 0 },
      fecha: { type: Date }
    }
  ],
  observaciones: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('ExpensePeriod', expensePeriodSchema);