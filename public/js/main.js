// public/js/main.js
let editingItemId = null;

document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 main.js: DOM listo');

  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const menuForm = document.getElementById('menuForm');
  const submitBtn = document.getElementById('submitBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const editModeText = document.getElementById('editModeText');
  const menuTableBody = document.getElementById('menuTableBody');

  // Menú móvil
  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  // Formulario
  if (menuForm) {
    menuForm.addEventListener('submit', handleFormSubmit);
  }

  // Botón cancelar edición
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', cancelEdit);
  }

  // ✅ Delegación de eventos para la tabla (Editar / Eliminar)
  if (menuTableBody) {
    menuTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;

      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === 'editar') editItem(id);
      if (action === 'eliminar') deleteItem(id);
    });
  }

  // Carga inicial
  loadMenuItems();
});


// ✅ Helper mejorado para headers de autenticación con debug
function getAuthHeaders() {
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.warn('🔑 No hay token en localStorage. Redirigiendo a login...');
    localStorage.clear();
    window.location.href = '/login.html';
    return null;
  }
  
  // Opcional: decodificar el token para ver si está expirado (sin librerías externas)
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Date.now() / 1000;
    if (payload.exp && payload.exp < now) {
      console.warn('🔑 Token expirado. Redirigiendo a login...');
      localStorage.clear();
      window.location.href = '/login.html';
      return null;
    }
  } catch (e) {
    // Si no se puede decodificar, asumimos que es inválido
    console.warn('🔑 Token inválido. Redirigiendo a login...');
    localStorage.clear();
    window.location.href = '/login.html';
    return null;
  }
  
  return { 
    'Content-Type': 'application/json', 
    'Authorization': `Bearer ${token}` 
  };
}

async function loadMenuItems() {
  console.log('📡 Cargando menú...');
  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch('/api/menu', { headers });
    if (!res.ok) throw new Error(`Error del servidor: ${res.status}`);

    const items = await res.json();
    console.log('✅ Items recibidos:', items.length);

    const tbody = document.getElementById('menuTableBody');
    if (!tbody) return;

    tbody.innerHTML = items.length === 0
      ? '<tr><td colspan="5" class="text-center">No hay items en el menú</td></tr>'
      : items.map(item => `
          <tr>
            <td>${item.nombre}</td>
            <td>$${Number(item.precio).toFixed(2)}</td>
            <td>${item.categoria}</td>
            <td>${item.disponible ? '✅ Disponible' : '❌ No disponible'}</td>
            <td>
              <button type="button" class="btn btn-edit" data-action="editar" data-id="${item._id}">Editar</button>
              <button type="button" class="btn btn-delete" data-action="eliminar" data-id="${item._id}">Eliminar</button>
            </td>
          </tr>
        `).join('');
  } catch (error) {
    console.error('💥 Error cargando menú:', error.message);
    alert('❌ No se pudo cargar el menú. Revisá la consola.');
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();
  if (!validateForm()) return;

  const submitBtn = document.getElementById('submitBtn');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = editingItemId ? 'Actualizando...' : 'Guardando...';
  submitBtn.disabled = true;

  const headers = getAuthHeaders();
  if (!headers) { submitBtn.disabled = false; submitBtn.textContent = originalText; return; }

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  data.precio = Number(data.precio);
  data.stock = Number(data.stock);

  const isEditing = !!editingItemId;
  const url = isEditing ? `/api/menu/${editingItemId}` : '/api/menu';
  const method = isEditing ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(data)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error ${res.status}`);
    }

    alert(isEditing ? '✅ Item actualizado correctamente' : '✅ Item agregado correctamente');
    e.target.reset();
    clearErrors();
    cancelEdit();
    loadMenuItems();
  } catch (error) {
    console.error('💥 Error al guardar:', error.message);
    alert('❌ ' + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = editingItemId ? 'Actualizar Item' : 'Agregar al Menú';
  }
}

async function editItem(id) {
  console.log('✏️ Cargando item para editar:', id);
  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch(`/api/menu/${id}`, { headers });
    if (!res.ok) throw new Error('Item no encontrado');

    const item = await res.json();
    if (!item) throw new Error('Item no existe');

    document.getElementById('nombre').value = item.nombre || '';
    document.getElementById('descripcion').value = item.descripcion || '';
    document.getElementById('precio').value = item.precio || '';
    document.getElementById('categoria').value = item.categoria || '';
    document.getElementById('stock').value = item.stock ?? 0;

    editingItemId = id;
    document.getElementById('submitBtn').textContent = 'Actualizar Item';
    document.getElementById('cancelEditBtn').style.display = 'inline-block';
    document.getElementById('editModeText').style.display = 'block';
    document.getElementById('menuForm').scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error('💥 Error al cargar item:', error.message);
    alert('❌ ' + error.message);
  }
}

async function deleteItem(id) {
  if (!confirm('¿Eliminar este ítem del menú? Esta acción no se puede deshacer.')) return;

  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch(`/api/menu/${id}`, { method: 'DELETE', headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error ${res.status}`);
    }

    alert('✅ Item eliminado correctamente');
    loadMenuItems();
  } catch (error) {
    console.error('💥 Error al eliminar:', error.message);
    alert('❌ ' + error.message);
  }
}

function validateForm() {
  clearErrors();
  let isValid = true;

  const fields = [
    { id: 'nombre', errorId: 'error-nombre', check: v => v.trim() !== '' },
    { id: 'descripcion', errorId: 'error-descripcion', check: v => v.trim() !== '' },
    { id: 'precio', errorId: 'error-precio', check: v => !isNaN(v) && Number(v) > 0 },
    { id: 'categoria', errorId: 'error-categoria', check: v => v !== '' },
    { id: 'stock', errorId: 'error-stock', check: v => !isNaN(v) && Number(v) >= 0 }
  ];

  fields.forEach(({ id, errorId, check }) => {
    const el = document.getElementById(id);
    if (!check(el?.value)) {
      showError(errorId);
      isValid = false;
    }
  });

  return isValid;
}

function showError(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('show');
}

function clearErrors() {
  document.querySelectorAll('.error').forEach(el => el.classList.remove('show'));
}

function cancelEdit() {
  editingItemId = null;
  document.getElementById('menuForm').reset();
  clearErrors();
  document.getElementById('submitBtn').textContent = 'Agregar al Menú';
  document.getElementById('cancelEditBtn').style.display = 'none';
  document.getElementById('editModeText').style.display = 'none';
}

console.log('✅ main.js cargado correctamente');