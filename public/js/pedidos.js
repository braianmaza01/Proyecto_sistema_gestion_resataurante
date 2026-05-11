let carrito = [];

// ✅ MANEJO DE 401 + REDIRECCIÓN LOGIN
function handleUnauthorized(status) {
  if (status === 401) {
    localStorage.clear();
    alert('Tu sesión expiró. Por favor, volvé a loguearte.');
    window.location.href = '/login.html';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const tipoPedido = document.getElementById('tipoPedido');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  if (tipoPedido) {
    tipoPedido.addEventListener('change', toggleCamposDelivery);
    toggleCamposDelivery();
  }

  cargarMenu();

  const btn = document.getElementById('btnConfirmarPedido');
  if (btn) btn.addEventListener('click', confirmarPedido);
});

async function cargarMenu() {
  try {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const res = await fetch('/api/menu', {
      headers
    });

    if (!res.ok) {
      handleUnauthorized(res.status);
      return;
    }

    const items = await res.json();
    const cont = document.getElementById('menuPedidos');
    if (!cont) return;

    cont.innerHTML = items.map(item => {
      const stock = item.stock ?? 0;
      const sinStock = stock <= 0;

      return `
        <div class="producto-card ${sinStock ? 'sin-stock' : ''}">
          <h3>${item.nombre}</h3>
          <p>${item.descripcion || ''}</p>
          <p><strong>Precio:</strong> $${Number(item.precio).toFixed(2)}</p>
          <p class="stock ${sinStock ? 'stock-rojo' : 'stock-verde'}"><strong>Stock:</strong> ${stock}</p>
          <input type="number" min="1" max="${stock}" value="1" id="qty-${item._id}" ${sinStock ? 'disabled' : ''}>
          <button class="btn" ${sinStock ? 'disabled' : ''}
            onclick="agregarAlPedido('${item._id}', '${item.nombre.replace(/'/g, "\\'")}', ${item.precio}, ${stock})">
            ${sinStock ? 'Sin stock' : 'Agregar'}
          </button>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Error cargando menú:', error);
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

  renderCarrito();
}

function renderCarrito() {
  const list = document.getElementById('carritoList');
  const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const deliveryFee = getDeliveryFee();
  const total = subtotal + deliveryFee;

  if (list) {
    const itemsHtml = carrito.map(item => `
      <li>
        ${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toFixed(2)}
        <button type="button" onclick="quitarDelCarrito('${item.menuItemId}')">Quitar</button>
      </li>
    `).join('');

    list.innerHTML = itemsHtml || '<li>No hay productos agregados</li>';
  }

  const subtotalEl = document.getElementById('subtotalPedido');
  if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);

  const deliveryEl = document.getElementById('deliveryFeeResumen');
  if (deliveryEl) deliveryEl.textContent = deliveryFee.toFixed(2);

  const totalEl = document.getElementById('totalPedido');
  if (totalEl) totalEl.textContent = total.toFixed(2);
}

function quitarDelCarrito(id) {
  carrito = carrito.filter(item => item.menuItemId !== id);
  renderCarrito();
}

function toggleCamposDelivery() {
  const tipoPedido = document.getElementById('tipoPedido')?.value || 'local';
  const deliveryFields = document.getElementById('deliveryFields');
  const isDelivery = tipoPedido === 'delivery';

  if (deliveryFields) deliveryFields.style.display = isDelivery ? 'block' : 'none';
  renderCarrito();
}

function getDeliveryFee() {
  const tipoPedido = document.getElementById('tipoPedido')?.value || 'local';
  if (tipoPedido !== 'delivery') return 0;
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
      body: JSON.stringify({
        items,
        tipoPedido,
        customerName,
        customerPhone,
        deliveryPerson,
        deliveryFee,
        paidToDelivery,
        pagado,
        metodoPago
      })
    });

    if (!res.ok) {
      handleUnauthorized(res.status);
      const data = await res.json();
      alert(data.error || 'Error al crear el pedido');
      return;
    }

    const data = await res.json();
    alert(`✅ ${data.message}\nNúmero de pedido: ${data.numeroPedido}\nTotal: $${Number(data.total).toFixed(2)}`);

    carrito = [];
    renderCarrito();
    cargarMenu();

    const pagadoEl = document.getElementById('pagado');
    if (pagadoEl) pagadoEl.checked = false;
  } catch (error) {
    alert('Error de conexión');
  }
}

console.log('pedidos.js loaded'); // 👈