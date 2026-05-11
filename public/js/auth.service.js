// public/js/auth.service.js → frontend

function requireAuth() {
  const token = localStorage.getItem('token');
  if (!token) {
    alert('Tu sesión expiró. Por favor, volvé a loguearte.');
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

function handleUnauthorized(status) {
  if (status === 401) {
    localStorage.clear();
    alert('Tu sesión expiró. Por favor, volvé a loguearte.');
    window.location.href = '/login.html';
  }
}

function getHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
}

window.authService = { getHeaders, handleUnauthorized, requireAuth };