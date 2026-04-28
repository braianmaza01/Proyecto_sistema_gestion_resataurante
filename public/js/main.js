// Navegación responsive
document.addEventListener('DOMContentLoaded', function () {
    const hamburger = document.getElementById('hamburger');
    const navList = document.getElementById('navList');
    const navLinks = document.querySelectorAll('.nav-link');

    // Toggle menú mobile
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            navList.classList.toggle('active');
        });
    }

    // Navegación activa
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            navList.classList.remove('active');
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

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        submitBtn.textContent = 'Guardando...';
        submitBtn.classList.add('loading');

        try {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            const response = await fetch('/api/menu', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                form.reset();
                clearErrors();
                loadMenuItems();
                alert('✅ Item agregado correctamente');
            } else {
                const error = await response.json();
                alert('❌ Error: ' + error.error);
            }
        } catch (error) {
            alert('❌ Error de conexión: ' + error.message);
        } finally {
            submitBtn.textContent = 'Agregar al Menú';
            submitBtn.classList.remove('loading');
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
    document.getElementById(errorId).classList.add('show');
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
        tbody.innerHTML = items.map(item => `
      <tr>
        <td>${item.nombre}</td>
        <td>$${item.precio.toFixed(2)}</td>
        <td>${item.categoria}</td>
        <td>${item.disponible ? '✅ Disponible' : '❌ No disponible'}</td>
        <td>
          <button onclick="deleteItem('${item._id}')">Eliminar</button>
        </td>
      </tr>
    `).join('');
    } catch (error) {
        console.error('Error cargando ítems:', error);
    }
}

async function deleteItem(id) {
    if (confirm('¿Eliminar este ítem?')) {
        try {
            await fetch(`/api/menu/${id}`, { method: 'DELETE' });
            loadMenuItems();
        } catch (error) {
            alert('Error al eliminar');
        }
    }
}