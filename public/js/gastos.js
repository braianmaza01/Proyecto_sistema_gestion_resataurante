// public/js/gastos.js
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 gastos.js: DOM listo');

  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const form = document.getElementById('gastoForm');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await crearGasto();
    });
  }

  cargarGastos();
});

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  if (!token) {
    localStorage.clear();
    window.location.href = '/login.html';
    return null;
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
}

async function cargarGastos() {
  console.log('📡 Cargando gastos...');
  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch('/api/expenses', { headers });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return window.location.href = '/login.html';
      throw new Error(`Error del servidor: ${res.status}`);
    }

    const gastos = await res.json();
    console.log('✅ Gastos recibidos:', gastos.length);
    renderGastos(gastos);
  } catch (error) {
    console.error('💥 Error cargando gastos:', error.message);
    alert('❌ Error al cargar los gastos: ' + error.message);
  }
}

function renderGastos(gastos) {
  const tbody = document.getElementById('gastosBody');
  const totalEl = document.getElementById('totalGastos');

  if (!tbody) return;

  // Calcular total
  const total = gastos.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

  if (gastos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;">No hay gastos registrados</td></tr>`;
    return;
  }

  tbody.innerHTML = gastos.map(g => {
    const fecha = g.createdAt ? new Date(g.createdAt).toLocaleDateString('es-AR') : '-';
    return `
      <tr>
        <td>${fecha}</td>
        <td>${g.detalle}</td>
        <td>$${Number(g.monto).toFixed(2)}</td>
        <td>
          <button type="button" class="btn btn-sm btn-eliminar-gasto" data-id="${g._id}">
            Eliminar
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// Event delegation para botones eliminar
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('.btn-eliminar-gasto');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!confirm('¿Eliminar este gasto?')) return;

  await eliminarGasto(id);
});

async function crearGasto() {
  const detalle = document.getElementById('detalle')?.value.trim();
  const monto = document.getElementById('monto')?.value;

  if (!detalle) return alert('El detalle es obligatorio');
  if (!monto || Number(monto) <= 0) return alert('El monto debe ser mayor a 0');

  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers,
      body: JSON.stringify({ detalle, monto: Number(monto) })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error ${res.status}`);
    }

    console.log('✅ Gasto creado');
    document.getElementById('gastoForm').reset();
    cargarGastos();
  } catch (error) {
    console.error('💥 Error al crear gasto:', error.message);
    alert('❌ ' + error.message);
  }
}

async function eliminarGasto(id) {
  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch(`/api/expenses/${id}`, {
      method: 'DELETE',
      headers
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error ${res.status}`);
    }

    console.log('✅ Gasto eliminado');
    cargarGastos();
  } catch (error) {
    console.error('💥 Error al eliminar:', error.message);
    alert('❌ ' + error.message);
  }
}

console.log('✅ gastos.js cargado correctamente');