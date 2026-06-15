// app.js
require('dotenv').config(); // ← Aseguramos que las variables de entorno estén disponibles

const express = require('express');
const cors = require('cors'); // ← NUEVO: Middleware para CORS
const path = require('path');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ✅ Configuración de CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // En producción, especificá tu dominio real
  credentials: true, // Permitir cookies/autenticación si se necesita
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ✅ Parseo de body requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, 'public')));

// ✅ Rutas de la API
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/users', require('./routes/users'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/expenses', require('./routes/expenses')); // NUEVO: Rutas para gastos

// ✅ Ruta para servir el login como página principal (opcional, si querés que / cargue login.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// ✅ Middleware para rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ✅ Middleware de manejo de errores (debe ir al final)
app.use(errorHandler);

module.exports = app;