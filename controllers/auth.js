const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const login = async (req, res) => {
  const { usuario, password } = req.body;

  try {
    const user = await User.findOne({ usuario, activo: true });
    if (!user) {
      return res.status(401).json({ error: 'Usuario o contraseña inválidos' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Usuario o contraseña inválidos' });
    }

    const payload = {
      id: user._id,
      email: user.usuario,
      rol: user.rol
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.json({
      token,
      user: {
        id: user._id,
        nombre: user.nombre,
        rol: user.rol
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const register = async (req, res) => {
  const { nombre, usuario, password, rol } = req.body;

  try {
    const userExists = await User.findOne({ usuario });
    if (userExists) {
      return res.status(400).json({ error: 'El usuario ya existe' });
    }

    const user = new User({
      nombre,
      usuario,
      password,
      rol
    });

    await user.save();

    res.status(201).json({
      message: 'Usuario creado correctamente',
      user: { id: user._id, nombre: user.nombre, rol: user.rol }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { login, register };