// public/js/pedidos.js
let carrito = [];

document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 pedidos.js: DOM listo');

  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const tipoPedido = document.getElementById('tipoPedido');
  const btnConfirmar = document.getElementById('btnConfirmarPedido');
  const menuContainer = document.getElementById('menuPedidos');
  const carritoList = document.getElementById('carritoList');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  if (tipoPedido) {
    tipoPedido.addEventListener('change', toggleCamposDelivery);
    toggleCamposDelivery();
  }

  if (btnConfirmar) {
    btnConfirmar.addEventListener('click', confirmarPedido);
  }

  // ✅ Botón flotante carrito
  const btnFlotante = document.getElementById('btnFlotanteCarrito');
  if (btnFlotante) {
    btnFlotante.addEventListener('click', () => {
      const carritoBox = document.querySelector('.carrito-box');
      if (carritoBox) {
        carritoBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // ✅ Event delegation para botones "Agregar" (seguro contra XSS)
  if (menuContainer) {
    menuContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-agregar');
      if (!btn || btn.disabled) return;

      agregarAlPedido(
        btn.dataset.id,
        btn.dataset.nombre,
        parseFloat(btn.dataset.precio),
        parseInt(btn.dataset.stock, 10)
      );
    });
  }

  // ✅ Event delegation para botones "Quitar"
  if (carritoList) {
    carritoList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-quitar');
      if (btn) quitarDelCarrito(btn.dataset.id);
    });
  }

  cargarMenu();
});

async function cargarMenu() {
  console.log('📡 Cargando menú desde /api/menu...');

  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };

  try {
    const res = await fetch('/api/menu', { headers });
    console.log('📥 Respuesta:', res.status, res.statusText);

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        console.warn('🔑 Token inválido o expirado. Redirigiendo a login...');
        localStorage.clear();
        window.location.href = '/login.html';
        return;
      }
      throw new Error(`Error del servidor: ${res.status}`);
    }

    const items = await res.json();
    console.log('✅ Items recibidos:', items.length);

    const cont = document.getElementById('menuPedidos');
    if (!cont) {
      console.error('❌ No se encontró el contenedor #menuPedidos en el HTML');
      return;
    }

    cont.innerHTML = items.map(item => {
      const stock = item.stock ?? 0;
      const sinStock = stock <= 0;
      // ✅ Escapamos comillas dobles para evitar rotura de HTML/XSS
      const nombreSeguro = (item.nombre || '').replace(/"/g, '&quot;');

      return `
        <div class="producto-card ${sinStock ? 'sin-stock' : ''}">
          <h3>${item.nombre}</h3>
          <p>${item.descripcion || ''}</p>
          <p><strong>Precio:</strong> $${Number(item.precio).toFixed(2)}</p>
          <p class="stock ${sinStock ? 'stock-rojo' : 'stock-verde'}"><strong>Stock:</strong> ${stock}</p>
          <input type="number" min="1" max="${stock}" value="1" id="qty-${item._id}" ${sinStock ? 'disabled' : ''}>
          <button type="button" class="btn btn-agregar"
                  data-id="${item._id}"
                  data-nombre="${nombreSeguro}"
                  data-precio="${item.precio}"
                  data-stock="${stock}"
                  ${sinStock ? 'disabled' : ''}>
            ${sinStock ? 'Sin stock' : 'Agregar'}
          </button>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error('💥 Error cargando menú:', error.message);
    const cont = document.getElementById('menuPedidos');
    if (cont) cont.innerHTML = `<p style="color:red; text-align:center;">Error al cargar el menú. Revisá la consola (F12)</p>`;
  }
}

function agregarAlPedido(id, nombre, precio, stock) {
  const input = document.getElementById(`qty-${id}`);
  if (!input) return;

  const cantidad = parseInt(input.value, 10);
  if (!cantidad || cantidad < 1) return alert('Cantidad inválida');
  if (cantidad > stock) return alert('No hay stock suficiente');

  const existente = carrito.find(i => i.menuItemId === id);
  if (existente) {
    if (existente.cantidad + cantidad > stock) return alert('Supera el stock disponible');
    existente.cantidad += cantidad;
  } else {
    carrito.push({ menuItemId: id, nombre, precio, cantidad });
  }

  input.value = 1; // Resetear input para mejor UX
  renderCarrito();
}

function renderCarrito() {
  const list = document.getElementById('carritoList');
  const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const deliveryFee = getDeliveryFee();
  const total = subtotal + deliveryFee;

  if (list) {
    list.innerHTML = carrito.length === 0
      ? '<li>No hay productos agregados</li>'
      : carrito.map(item => `
          <li>
            ${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toFixed(2)}
            <button type="button" class="btn btn-quitar" data-id="${item.menuItemId}">Quitar</button>
          </li>
        `).join('');
  }

  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('subtotalPedido', subtotal.toFixed(2));
  setEl('deliveryFeeResumen', deliveryFee.toFixed(2));
  setEl('totalPedido', total.toFixed(2));

  // ✅ Actualizar badge del botón flotante
  const badge = document.getElementById('carritoBadge');
  if (badge) {
    const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    badge.textContent = totalItems;
    if (totalItems > 0) {
      badge.classList.remove('oculto');
    } else {
      badge.classList.add('oculto');
    }
  }
}


function quitarDelCarrito(id) {
  carrito = carrito.filter(item => item.menuItemId !== id);
  renderCarrito();
}

function toggleCamposDelivery() {
  const tipo = document.getElementById('tipoPedido')?.value || 'local';
  const deliveryFields = document.getElementById('deliveryFields');
  if (deliveryFields) deliveryFields.style.display = tipo === 'delivery' ? 'block' : 'none';
  renderCarrito();
}

function getDeliveryFee() {
  if (document.getElementById('tipoPedido')?.value !== 'delivery') return 0;
  return parseFloat(document.getElementById('deliveryFee')?.value) || 0;
}

async function confirmarPedido() {
  if (carrito.length === 0) return alert('No hay productos en el pedido');

  const tipoPedido = document.getElementById('tipoPedido')?.value || 'local';
  const customerName = document.getElementById('customerName')?.value.trim() || '';
  const customerPhone = document.getElementById('customerPhone')?.value.trim() || '';
  const deliveryPerson = document.getElementById('deliveryPerson')?.value.trim() || '';
  const deliveryFee = getDeliveryFee();
  const paidToDelivery = document.getElementById('paidToDelivery')?.checked || false;
  const pagado = document.getElementById('pagado')?.checked || false;
  const metodoPago = document.getElementById('metodoPago')?.value || 'efectivo';
  const nota = document.getElementById('notaPedido')?.value.trim() || ''; // ✅ Agregamos esto


  if (tipoPedido === 'delivery' && !deliveryPerson) {
    return alert('Debés indicar el repartidor');
  }

  try {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };

    const items = carrito.map(({ menuItemId, cantidad }) => ({ menuItemId, cantidad }));

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({ items, tipoPedido, customerName, customerPhone, deliveryPerson, deliveryFee, paidToDelivery, pagado, metodoPago, nota })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      if (res.status === 401) { localStorage.clear(); window.location.href = '/login.html'; }
      throw new Error(err.error || `Error ${res.status}`);
    }

    const data = await res.json();
    alert(`✅ ${data.message}\nNúmero: ${data.numeroPedido}\nTotal: $${Number(data.total).toFixed(2)}`);

    carrito = [];
    renderCarrito();
    cargarMenu();
    const pagadoEl = document.getElementById('pagado');
    if (pagadoEl) pagadoEl.checked = false;
    const notaEl = document.getElementById('notaPedido');  // ✅ Agregamos esto
    if (notaEl) notaEl.value = '';
  } catch (error) {
    console.error('💥 Error al confirmar:', error.message);
    alert('❌ ' + error.message);
  }
}

console.log('✅ pedidos.js cargado correctamente');