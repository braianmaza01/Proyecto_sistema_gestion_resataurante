const express = require('express');
const path = require('path');
const errorHandler = require('./middleware/errorHandler');
const app = express();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));


app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/users', require('./routes/users'));


app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});


app.use(errorHandler); // ❌ NO: app.use(errorHandler());


module.exports = app;