let pedidos = [];

document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const filtroTipo = document.getElementById('filtroTipo');
  const filtroEstado = document.getElementById('filtroEstado');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  if (filtroTipo) filtroTipo.addEventListener('change', renderHistorial);
  if (filtroEstado) filtroEstado.addEventListener('change', renderHistorial);

  cargarHistorial();
});

async function cargarHistorial() {
  try {
    const res = await fetch('/api/orders');
    const data = await res.json();

    if (!res.ok) {
      pedidos = [];
      renderHistorial('Error al cargar el historial');
      return;
    }

    pedidos = Array.isArray(data) ? data : [];
    renderHistorial();
  } catch (error) {
    pedidos = [];
    renderHistorial('Error de conexión');
  }
}

function renderHistorial(message = '') {
  const tbody = document.getElementById('historialBody');
  const resumen = document.getElementById('resumenVentas');
  if (!tbody || !resumen) return;

  const tipo = document.getElementById('filtroTipo')?.value || 'todos';
  const estado = document.getElementById('filtroEstado')?.value || 'todos';

  const filtrados = pedidos.filter(order => {
    const okTipo = tipo === 'todos' || order.tipoPedido === tipo;
    const okEstado = estado === 'todos' || order.estado === estado;
    return okTipo && okEstado;
  });

  const totalVentas = filtrados.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalDelivery = filtrados
    .filter(o => o.tipoPedido === 'delivery')
    .reduce((acc, o) => acc + Number(o.deliveryFee || 0), 0);
  const pedidosPagados = filtrados.filter(o => o.pagado).length;
  const pedidosPendientes = filtrados.filter(o => !o.pagado).length;

  resumen.innerHTML = `
    <div class="form-actions">
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Total ventas</label>
        <div class="edit-mode">$${totalVentas.toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Ganancia delivery</label>
        <div class="edit-mode">$${totalDelivery.toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Pedidos pagados</label>
        <div class="edit-mode">${pedidosPagados}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Pedidos pendientes</label>
        <div class="edit-mode">${pedidosPendientes}</div>
      </div>
    </div>
  `;

  if (message) {
    tbody.innerHTML = `<tr><td colspan="8">${message}</td></tr>`;
    return;
  }

  if (!filtrados.length) {
    tbody.innerHTML = `<tr><td colspan="8">No hay ventas con esos filtros</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados.map(order => {
    const fecha = order.createdAt ? new Date(order.createdAt).toLocaleString('es-AR') : '-';
    const cliente = order.customerName?.trim() ? order.customerName : 'Sin nombre';
    const total = Number(order.total || 0).toFixed(2);
    const pagado = order.pagado ? 'Sí' : 'No';
    const estadoActual = order.estado || 'Pendiente';
    const isPagado = !!order.pagado;
    const isFinal = ['Entregado', 'Cancelado'].includes(estadoActual);

    return `
      <tr>
        <td>${order.numeroPedido ?? '-'}</td>
        <td>${fecha}</td>
        <td>${cliente}</td>
        <td>${order.tipoPedido || '-'}</td>
        <td>${pagado}</td>
        <td>$${total}</td>
        <td>${estadoActual}</td>
        <td>
          <div style="display:flex; flex-direction:column; gap:6px; min-width:160px;">
            <button type="button" class="btn" onclick="verDetalle('${order._id}')">Ver</button>
            <button type="button" class="btn" onclick="marcarPagado('${order._id}', true)" ${isPagado || isFinal ? 'disabled' : ''}>Pagado</button>
            <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'En preparación')" ${!isPagado || isFinal || estadoActual === 'En preparación' ? 'disabled' : ''}>En prep.</button>
            <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'Listo')" ${!isPagado || isFinal || estadoActual === 'Listo' ? 'disabled' : ''}>Listo</button>
            <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'Entregado')" ${!isPagado || isFinal || estadoActual === 'Entregado' ? 'disabled' : ''}>Entregado</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function cambiarEstado(id, estado) {
  try {
    const res = await fetch(`/api/orders/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado })
    });

    const data = await res.json();
    if (!res.ok) return alert(data.error || 'No se pudo cambiar el estado');

    await cargarHistorial();
  } catch (error) {
    alert('Error de conexión');
  }
}

async function marcarPagado(id, pagado) {
  try {
    const res = await fetch(`/api/orders/${id}/pago`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pagado })
    });

    const data = await res.json();
    if (!res.ok) return alert(data.error || 'No se pudo actualizar el pago');

    await cargarHistorial();
  } catch (error) {
    alert('Error de conexión');
  }
}

async function verDetalle(id) {
  try {
    const res = await fetch(`/api/orders/${id}`);
    const order = await res.json();

    if (!res.ok) {
      return alert(order.error || 'No se pudo cargar el pedido');
    }

    const items = order.items.map(item => `${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toFixed(2)}`).join('\n');

    alert(
      `Pedido #${order.numeroPedido}\n` +
      `Cliente: ${order.customerName || 'Sin nombre'}\n` +
      `Teléfono: ${order.customerPhone || '-'}\n` +
      `Tipo: ${order.tipoPedido}\n` +
      `Pagado: ${order.pagado ? 'Sí' : 'No'}\n` +
      `Estado: ${order.estado}\n` +
      `Total: $${Number(order.total || 0).toFixed(2)}\n\n` +
      `Items:\n${items}`
    );
  } catch (error) {
    alert('Error de conexión');
  }
}