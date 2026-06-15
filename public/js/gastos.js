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

  // ✅ Botón cerrar período
  const btnCerrar = document.getElementById('btnCerrarPeriodo');
  if (btnCerrar) btnCerrar.addEventListener('click', cerrarPeriodo)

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
  const lista = document.getElementById('gastosLista');
  const totalEl = document.getElementById('totalGastos');

  if (!lista) return;

  const total = gastos.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

  const btnCerrar = document.getElementById('btnCerrarPeriodo');
  if (btnCerrar) btnCerrar.style.display = gastos.length > 0 ? 'inline-block' : 'none';

  if (gastos.length === 0) {
    lista.innerHTML = `<p style="text-align:center; color:#888;">No hay gastos registrados</p>`;
    return;
  }

  lista.innerHTML = gastos.map(g => {
    const fecha = g.createdAt ? new Date(g.createdAt).toLocaleDateString('es-AR') : '-';
    return `
      <div class="form-container" style="max-width: 100%; margin: 0; padding: 1rem 1.25rem;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
          <div style="flex: 1;">
            <div style="font-weight: 600; color: #2c3e50; margin-bottom: 2px;">${g.detalle}</div>
            <div style="font-size: 0.85rem; color: #888;">${fecha}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">
            <span style="font-size: 1rem; font-weight: 600; color: #2c3e50;">$${Number(g.monto).toFixed(2)}</span>
            <button type="button" class="btn btn-sm btn-eliminar-gasto"
              data-id="${g._id}"
              style="background: #FCEBEB; border: 1px solid #A32D2D; color: #791F1F; width: auto;">
              Eliminar
            </button>
          </div>
        </div>
      </div>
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

async function cerrarPeriodo() {
  if (!confirm('¿Cerrar el período actual? Los gastos se van a archivar y la lista quedará vacía para empezar de nuevo.')) return;

  const headers = getAuthHeaders();
  if (!headers) return;

  const observaciones = prompt('Observaciones del período (opcional):') || '';

  try {
    const res = await fetch('/api/expenses/close-period', {
      method: 'POST',
      headers,
      body: JSON.stringify({ observaciones })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error ${res.status}`);
    }

    const data = await res.json();
    alert(`✅ ${data.message}\nTotal archivado: $${Number(data.period.totalGastos).toFixed(2)}`);
    cargarGastos();
  } catch (error) {
    console.error('💥 Error al cerrar período:', error.message);
    alert('❌ ' + error.message);
  }
}

console.log('✅ gastos.js cargado correctamente');