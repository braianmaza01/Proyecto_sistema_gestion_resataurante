// ✅ ACCESO SEGURO A auth.service (evita errores de declaración duplicada)
// No usamos destructuring para evitar "Identifier already declared"
function getHeaders() {
  return window.authService?.getHeaders?.() || { 'Content-Type': 'application/json' };
}

function handleUnauthorized(status) {
  return window.authService?.handleUnauthorized?.(status);
}

function requireAuth() {
  return window.authService?.requireAuth?.() ?? true;
}

let editingItemId = null;
let originalFormData = null;

document.addEventListener('DOMContentLoaded', function () {
  console.log('🚀 main.js: DOM cargado');
  
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const navLinks = document.querySelectorAll('.nav-link');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => {
      navList.classList.toggle('active');
    });
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      if (navList) navList.classList.remove('active');
    });
  });

  const form = document.getElementById('menuForm');
  if (form) {
    console.log('📋 Formulario de menú encontrado, inicializando...');
    initForm();
    loadMenuItems();
  }
});

// ✅ Cargar menú con token y manejo de expiración
async function loadMenuItems() {
  console.log('🔄 Cargando items del menú...');
  
  if (!requireAuth()) {
    console.warn('⚠️ requireAuth() falló');
    return;
  }

  try {
    const headers = getHeaders();
    console.log('🔐 Headers:', headers);
    
    const response = await fetch('/api/menu', { headers });
    console.log('📡 Status de /api/menu:', response.status);

    if (!response.ok) {
      handleUnauthorized(response.status);
      if (response.status === 404) {
        console.error('❌ Endpoint /api/menu no encontrado. Revisá routes/menu.js y server.js');
      } else if (response.status === 401) {
        console.error('❌ Token inválido o expirado');
      }
      return;
    }

    const items = await response.json();
    console.log('📦 Items recibidos:', items.length);
    
    const tbody = document.getElementById('menuTableBody');
    if (!tbody) {
      console.error('❌ No se encontró #menuTableBody en el HTML');
      return;
    }
    
    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay items en el menú</td></tr>';
      return;
    }
    
    tbody.innerHTML = items
      .map(item => `
        <tr>
          <td>${item.nombre}</td>
          <td>$${Number(item.precio).toFixed(2)}</td>
          <td>${item.categoria}</td>
          <td>${item.disponible ? '✅ Disponible' : '❌ No disponible'}</td>
          <td>
            <button class="btn-edit" onclick="editItem('${item._id}')">Editar</button>
            <button class="btn-delete" onclick="deleteItem('${item._id}')">Eliminar</button>
          </td>
        </tr>
      `)
      .join('');
      
    console.log('✅ Menú renderizado correctamente');
    
  } catch (error) {
    console.error('💥 Error cargando menú:', error);
    alert('Error de conexión: ' + error.message);
  }
}

// ✅ Formulario con token y manejo de expiración
function initForm() {
  const form = document.getElementById('menuForm');
  const submitBtn = document.getElementById('submitBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const editModeText = document.getElementById('editModeText');

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      cancelEdit();
    });
  }

  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validateForm()) return;

      const isEditing = !!editingItemId;
      if (submitBtn) {
        submitBtn.textContent = isEditing ? 'Actualizando...' : 'Guardando...';
        submitBtn.classList.add('loading');
      }

      try {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        const url = isEditing ? `/api/menu/${editingItemId}` : '/api/menu';
        const method = isEditing ? 'PUT' : 'POST';

        const headers = getHeaders();

        console.log(`📤 ${method} ${url}`, data);
        
        const response = await fetch(url, {
          method,
          headers,
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          handleUnauthorized(response.status);
          const error = await response.json();
          alert('❌ Error: ' + error.error);
          return;
        }

        form.reset();
        clearErrors();
        loadMenuItems();
        alert(isEditing ? '✅ Item actualizado correctamente' : '✅ Item agregado correctamente');
        cancelEdit();
      } catch (error) {
        console.error('💥 Error en submit:', error);
        alert('❌ Error de conexión: ' + error.message);
      } finally {
        if (submitBtn) {
          submitBtn.classList.remove('loading');
          submitBtn.textContent = editingItemId ? 'Actualizar Item' : 'Agregar al Menú';
        }
      }
    });
  }
}

// ✅ DELETE con token y manejo de expiración
async function deleteItem(id) {
  if (!confirm('¿Eliminar este ítem?')) return;

  if (!requireAuth()) return;

  try {
    const headers = getHeaders();
    console.log(`🗑️ DELETE /api/menu/${id}`);
    
    const response = await fetch(`/api/menu/${id}`, {
      method: 'DELETE',
      headers
    });

    if (!response.ok) {
      handleUnauthorized(response.status);
      const error = await response.json();
      alert('❌ Error: ' + (error.error || 'No se pudo eliminar el ítem'));
      return;
    }

    loadMenuItems();
    alert('✅ Item eliminado correctamente');
  } catch (error) {
    console.error('💥 Error al eliminar:', error);
    alert('Error al eliminar');
  }
}

// ✅ Cargar item para edición - CORREGIDO: ahora usa /api/menu/:id
async function editItem(id) {
  console.log(`✏️ Editando item: ${id}`);
  
  if (!requireAuth()) return;

  try {
    const headers = getHeaders();
    
    // ✅ CORRECCIÓN: Fetch directo por ID en lugar de traer todos y filtrar
    const response = await fetch(`/api/menu/${id}`, { headers });
    console.log('📡 Status de /api/menu/:id:', response.status);

    if (!response.ok) {
      handleUnauthorized(response.status);
      if (response.status === 404) {
        alert('❌ Item no encontrado en la base de datos');
      }
      return;
    }

    const item = await response.json();
    console.log('📦 Item cargado:', item);

    if (!item) {
      alert('No se encontró el ítem');
      return;
    }

    // Llenar el formulario con los datos del item
    document.getElementById('nombre').value = item.nombre || '';
    document.getElementById('descripcion').value = item.descripcion || '';
    document.getElementById('precio').value = item.precio || '';
    document.getElementById('categoria').value = item.categoria || '';
    document.getElementById('stock').value = item.stock ?? 0;

    editingItemId = id;
    originalFormData = {
      nombre: item.nombre,
      descripcion: item.descripcion,
      precio: item.precio,
      categoria: item.categoria,
      stock: item.stock
    };

    const submitBtn = document.getElementById('submitBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editModeText = document.getElementById('editModeText');

    if (submitBtn) submitBtn.textContent = 'Actualizar Item';
    if (cancelEditBtn) cancelEditBtn.style.display = 'inline-block';
    if (editModeText) editModeText.style.display = 'block';

    document.getElementById('menuForm').scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error('💥 Error al cargar ítem para edición:', error);
    alert('Error al cargar el ítem para edición');
  }
}

// Validation functions
function validateForm() {
  clearErrors();
  let isValid = true;

  const nombre = document.getElementById('nombre')?.value.trim();
  const descripcion = document.getElementById('descripcion')?.value.trim();
  const precioInput = document.getElementById('precio')?.value;
  const precio = precioInput ? parseFloat(precioInput) : NaN;
  const categoria = document.getElementById('categoria')?.value;
  const stockInput = document.getElementById('stock')?.value;
  const stock = stockInput ? parseInt(stockInput) : NaN;

  if (!document.getElementById('stock') || isNaN(stock) || stock < 0) {
    showError('error-stock');
    isValid = false;
  }

  if (!nombre) {
    showError('error-nombre');
    isValid = false;
  }
  if (!descripcion) {
    showError('error-descripcion');
    isValid = false;
  }
  if (!document.getElementById('precio') || precio <= 0 || isNaN(precio)) {
    showError('error-precio');
    isValid = false;
  }
  if (!categoria) {
    showError('error-categoria');
    isValid = false;
  }

  return isValid;
}

function showError(errorId) {
  const errorEl = document.getElementById(errorId);
  if (errorEl) errorEl.classList.add('show');
}

function clearErrors() {
  document.querySelectorAll('.error').forEach(error => {
    error.classList.remove('show');
  });
}

function cancelEdit() {
  const form = document.getElementById('menuForm');
  const submitBtn = document.getElementById('submitBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const editModeText = document.getElementById('editModeText');

  editingItemId = null;
  originalFormData = null;

  if (form) form.reset();
  clearErrors();

  if (submitBtn) submitBtn.textContent = 'Agregar al Menú';
  if (cancelEditBtn) cancelEditBtn.style.display = 'none';
  if (editModeText) editModeText.style.display = 'none';
}

console.log('✅ main.js cargado correctamente');