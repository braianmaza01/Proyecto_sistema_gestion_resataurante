// test-bcrypt.js
const bcrypt = require('bcryptjs');

async function main() {
  const plainPassword = 'admin123';

  const saltRounds = 12;
  const hashed = await bcrypt.hash(plainPassword, saltRounds);

  console.log('Contraseña en texto plano:', plainPassword);
  console.log('Hash generado:');
  console.log(hashed);
}

main();