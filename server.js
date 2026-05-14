require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
}

start();

// Ejecutá esto temporalmente en server.js o en una ruta de debug:
const Order = require('./models/Order');
async function debug() {
  const hoy = new Date();
  const start = new Date(hoy); start.setUTCHours(0,0,0,0);
  const end = new Date(hoy); end.setUTCHours(23,59,59,999);
  const pedidos = await Order.find({ createdAt: { $gte: start, $lte: end } });
  console.log('Pedidos hoy (UTC):', pedidos.map(p => ({ 
    numero: p.numeroPedido, 
    estado: p.estado, 
    total: p.total,
    createdAt: p.createdAt 
  })));
}
debug();