// Navegación responsive
let editingItemId = null; // Para seguimiento de edición
let originalFormData = null; // Para restaurar datos originales

document.addEventListener('DOMContentLoaded', function () {
    const hamburger = document.getElementById('hamburger');
    const navList = document.getElementById('navList');
    const navLinks = document.querySelectorAll('.nav-link');

    // Toggle menú mobile
    if (hamburger && navList) {
        hamburger.addEventListener('click', () => {
            navList.classList.toggle('active');
        });
    }

    // Navegación activa
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
          if (navList) navList.classList.remove('active');
        });
    });

    // Validación y CRUD en datos.html
    const form = document.getElementById('menuForm');
    if (form) {
        initForm();
        loadMenuItems();
    }
});

function initForm() {
    const form = document.getElementById('menuForm');
    const submitBtn = document.getElementById('submitBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editModeText = document.getElementById('editModeText');

    cancelEditBtn.addEventListener('click', () => {
        cancelEdit();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        const isEditing = !!editingItemId;
        submitBtn.textContent = isEditing ? 'Actualizando...': 'Guardando...';
        submitBtn.classList.add('loading');

        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            const url = isEditing ? `/api/menu/${editingItemId}` : '/api/menu';
            const method = isEditing ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                form.reset();
                clearErrors();
                loadMenuItems();
                alert(isEditing ? '✅ Item actualizado correctamente' : '✅ Item agregado correctamente');
                cancelEdit()
            } else {
                const error = await response.json();
                alert('❌ Error: ' + error.error);
            }
        } catch (error) {
            alert('❌ Error de conexión: ' + error.message);
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.textContent = editingItemId ? 'Actualizar Item' : 'Agregar al Menú';
        }
    });
}

function validateForm() {
    clearErrors();
    let isValid = true;

    const nombre = document.getElementById('nombre').value.trim();
    const descripcion = document.getElementById('descripcion').value.trim();
    const precio = parseFloat(document.getElementById('precio').value);
    const categoria = document.getElementById('categoria').value;
    const stock = parseInt(document.getElementById('stock').value);

if (isNaN(stock) || stock < 0) {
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
    if (precio <= 0 || isNaN(precio)) {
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
    // document.getElementById(errorId).classList.add('show');
    const errorE1 = document.getElementById(errorId);
    if (errorE1) errorE1.classList.add('show');
}

function clearErrors() {
    document.querySelectorAll('.error').forEach(error => {
        error.classList.remove('show');
    });
}

async function loadMenuItems() {
    try {
        const response = await fetch('/api/menu');
        const items = await response.json();

        const tbody = document.getElementById('menuTableBody');
        if (!tbody) return;

        tbody.innerHTML = items.map(item => `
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
    `).join('');
    } catch (error) {
        console.error('Error cargando ítems:', error);
    }
}

async function editItem(id) {
    try {
        const response = await fetch('/api/menu');
        const items = await response .json();
        const item = items.find(i => i._id === id);
        if (!item) {
            alert('No se enconctró el ítem');
            return;
        }
        
        document.getElementById('nombre').value = item.nombre;
        document.getElementById('descripcion').value = item.descripcion;
        document.getElementById('precio').value = item.precio;
        document.getElementById('categoria').value = item.categoria;
        document.getElementById('stock').value = item.stock;

        editingItemId = id;
        originalFormData = {
            nombre: item.nombre,
            descripcion: item.descripcion,
            precio: item.precio,
            categoria: item.categoria,
            stock: item.stock
        };

        document.getElementById('submitBtn').textContent = 'Actualizar Item';
        document.getElementById('cancelEditBtn').style.display = 'inline-block';
        document.getElementById('editModeText').style.display = 'block';

        document.getElementById('menuForm').scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        alert('Error al cargar el ítem para edición');
    }
}

function cancelEdit() {
    const form = document.getElementById('menuForm');
    const submitBtn = document.getElementById('submitBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editModeText = document.getElementById('editModeText');

    editingItemId = null;
    originalFormData = null;

    form.reset();
    clearErrors();

    submitBtn.textContent = 'Agregar al Menú';
    if (cancelEditBtn) cancelEditBtn.style.display = 'none';
    if (editModeText) editModeText.style.display = 'none';
}

async function deleteItem(id) {
    if (!confirm('¿Eliminar este ítem?')) return;
         
         try {
           const response = await fetch(`/api/menu/${id}`, 
            {method: 'DELETE'});

            if (response.ok) {
                loadMenuItems();
                alert('✅ Item eliminado correctamente');
            }else{
                const error = await response.json();
                alert('❌ Error: ' + error.error || 'No se pudo eliminar el ítem');
            }
        } catch (error) {
            alert('Error al eliminar');
        }
    }
