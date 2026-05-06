const User = require('../models/User');
const jwt = require('jsonwebtoken');

function signToken(user) {
  return jwt.sign(
    { id: user._id, usuario: user.usuario, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function getUsers() {
  return User.find().select('-password').sort({ createdAt: -1 });
}

async function getUserById(id) {
  return User.findById(id).select('-password');
}

async function createUser(data) {
  const { nombre, usuario, password, rol = 'caja' } = data;

  if (!nombre || !String(nombre).trim()) throw new Error('El nombre es obligatorio');
  if (!usuario || !String(usuario).trim()) throw new Error('El usuario es obligatorio');
  if (!password || String(password).length < 4) throw new Error('La contraseña es inválida');
  if (!['admin', 'caja', 'cocina', 'delivery'].includes(rol)) throw new Error('Rol inválido');

  const exists = await User.findOne({ usuario: String(usuario).trim() });
  if (exists) throw new Error('El usuario ya existe');

  const user = new User({
    nombre: String(nombre).trim(),
    usuario: String(usuario).trim(),
    password,
    rol
  });

  await user.save();
  const plain = user.toObject();
  delete plain.password;
  return plain;
}

async function updateUser(id, data) {
  const user = await User.findById(id);
  if (!user) return null;

  if (data.nombre !== undefined) user.nombre = String(data.nombre).trim();
  if (data.usuario !== undefined) user.usuario = String(data.usuario).trim();
  if (data.rol !== undefined) {
    if (!['admin', 'caja', 'cocina', 'delivery'].includes(data.rol)) throw new Error('Rol inválido');
    user.rol = data.rol;
  }
  if (data.activo !== undefined) user.activo = Boolean(data.activo);
  if (data.password !== undefined && String(data.password).length >= 4) user.password = data.password;

  await user.save();
  const plain = user.toObject();
  delete plain.password;
  return plain;
}

async function deleteUser(id) {
  return User.findByIdAndDelete(id);
}

async function login(usuario, password) {
  if (!usuario || !password) throw new Error('Usuario y contraseña son obligatorios');

  const user = await User.findOne({ usuario: String(usuario).trim(), activo: true });
  if (!user) throw new Error('Credenciales inválidas');

  const ok = await user.comparePassword(password);
  if (!ok) throw new Error('Credenciales inválidas');

  const plain = user.toObject();
  delete plain.password;

  return { user: plain, token: signToken(user) };
}

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  login
};