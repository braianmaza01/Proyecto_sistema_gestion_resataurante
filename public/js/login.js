// public/js/login.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const errorElement = document.getElementById('errorMessage');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usuario = document.getElementById('usuario').value.trim();
    const password = document.getElementById('password').value;

    errorElement.textContent = '';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, password })
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        // Redirigir al dashboard principal (ajusta la ruta según tu proyecto)
        window.location.href = '/index.html';
      } else {
        errorElement.textContent = data.error || 'Error de login';
      }
    } catch (err) {
      errorElement.textContent = 'Error de conexión';
    }
  });
});