// public/js/historial.js
let pedidos = [];

document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 historial.js: DOM listo');
  
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const filtroTipo = document.getElementById('filtroTipo');
  const filtroEstado = document.getElementById('filtroEstado');
  const btnActualizar = document.getElementById('btnActualizar');
  const historialBody = document.getElementById('historialBody');
  const resumenVentas = document.getElementById('resumenVentas');

  // Menú móvil
  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  // Filtros automáticos al cambiar
  if (filtroTipo) filtroTipo.addEventListener('change', cargarHistorial);
  if (filtroEstado) filtroEstado.addEventListener('change', cargarHistorial);

  // Botón actualizar manual
  if (btnActualizar) {
    btnActualizar.addEventListener('click', () => {
      console.log('🔄 Actualización manual solicitada');
      cargarHistorial();
    });
  }

  // Carga inicial
  cargarHistorial();
});

async function cargarHistorial() {
  console.log('📡 Cargando historial desde /api/orders...');
  
  // ✅ NUEVO: Limpiar el array local ANTES del fetch para evitar datos cacheados
  pedidos = [];
  
  const token = localStorage.getItem('token');
  if (!token) {
    console.warn('🔑 Sin token. Redirigiendo a login...');
    window.location.href = '/login.html';
    return;
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  const tipo = document.getElementById('filtroTipo')?.value || 'todos';
  const estado = document.getElementById('filtroEstado')?.value || 'todos';

  const params = new URLSearchParams();
  if (tipo !== 'todos') params.append('tipoPedido', tipo);
  if (estado !== 'todos') params.append('estado', estado);
  params.append('_', Date.now()); // Cache buster

  const url = `/api/orders?${params.toString()}`;
  console.log('🔗 URL:', url);

  try {
    const res = await fetch(url, { headers, cache: 'no-store' });
    console.log('📥 Respuesta:', res.status, res.statusText);

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        localStorage.clear();
        window.location.href = '/login.html';
        return;
      }
      throw new Error(`Error del servidor: ${res.status}`);
    }

    const data = await res.json();
    pedidos = Array.isArray(data) ? data : [];
    console.log('✅ Pedidos recibidos:', pedidos.length);
    renderHistorial();
  } catch (error) {
    console.error('💥 Error cargando historial:', error.message);
    renderHistorial('Error de conexión. Revisá la consola (F12).');
  }
}

function renderHistorial(message = '') {
  const tbody = document.getElementById('historialBody');
  const resumen = document.getElementById('resumenVentas');
  
  if (!tbody) {
    console.error('❌ No se encontró #historialBody en el HTML');
    return;
  }

  const tipo = document.getElementById('filtroTipo')?.value || 'todos';
  const estado = document.getElementById('filtroEstado')?.value || 'todos';

  const filtrados = pedidos.filter(order => {
    if (!order) return false;
    const okTipo = tipo === 'todos' || order.tipoPedido === tipo;
    const okEstado = estado === 'todos' || order.estado === estado;
    return okTipo && okEstado;
  });

  const { totalVentas, totalDelivery, pedidosPagados, pedidosPendientes } = calcularResumen(filtrados);

  if (resumen) {
    resumen.innerHTML = generarResumenHTML(totalVentas, totalDelivery, pedidosPagados, pedidosPendientes);
  }

  if (message) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="color:#e74c3c;">${message}</td></tr>`;
    return;
  }

  if (!filtrados.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center">No hay pedidos con esos filtros</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados.map(crearFilaPedido).join('');
}

function calcularResumen(orders) {
  const paraSuma = orders.filter(o => o.estado !== 'Cancelado');
  const totalVentas = paraSuma.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalDelivery = paraSuma
    .filter(o => o.tipoPedido === 'delivery')
    .reduce((acc, o) => acc + Number(o.deliveryFee || 0), 0);
  const pedidosPagados = paraSuma.filter(o => o.pagado).length;
  const pedidosPendientes = paraSuma.filter(o => !o.pagado).length;
  return { totalVentas, totalDelivery, pedidosPagados, pedidosPendientes };
}

function generarResumenHTML(totalVentas, totalDelivery, pedidosPagados, pedidosPendientes) {
  return `
    <div class="form-actions" style="display:flex; gap:12px; flex-wrap:wrap; margin-top:0;">
      <div class="form-group" style="flex:1; min-width:180px;">
        <label>Total ventas</label>
        <div class="edit-mode">$${Number(totalVentas || 0).toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex:1; min-width:180px;">
        <label>Ganancia delivery</label>
        <div class="edit-mode">$${Number(totalDelivery || 0).toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex:1; min-width:180px;">
        <label>Pedidos pagados</label>
        <div class="edit-mode">${pedidosPagados}</div>
      </div>
      <div class="form-group" style="flex:1; min-width:180px;">
        <label>Pedidos pendientes</label>
        <div class="edit-mode">${pedidosPendientes}</div>
      </div>
    </div>
  `;
}

function crearFilaPedido(order) {
  if (!order) return '';
  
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
        <div style="display:flex; flex-direction:column; gap:4px; align-items: flex-start;">
          <button type="button" class="btn btn-sm btn-accion" data-action="ver" data-id="${order._id}">Ver</button>
          <button type="button" class="btn btn-sm btn-accion" data-action="pagado" data-id="${order._id}" ${isPagado || isFinal ? 'disabled' : ''}>Pagado</button>
          <button type="button" class="btn btn-sm btn-accion" data-action="estado" data-estado="En preparación" data-id="${order._id}" ${!isPagado || isFinal || estadoActual === 'En preparación' ? 'disabled' : ''}>En prep.</button>
          <button type="button" class="btn btn-sm btn-accion" data-action="estado" data-estado="Listo" data-id="${order._id}" ${!isPagado || isFinal || estadoActual === 'Listo' ? 'disabled' : ''}>Listo</button>
          <button type="button" class="btn btn-sm btn-accion" data-action="estado" data-estado="Entregado" data-id="${order._id}" ${!isPagado || isFinal || estadoActual === 'Entregado' ? 'disabled' : ''}>Entregado</button>
          <button type="button" class="btn btn-sm btn-accion" data-action="estado" data-estado="Cancelado" data-id="${order._id}" ${isFinal ? 'disabled' : ''}>Cancelar</button>
        </div>
      </td>
    </tr>
  `;
}

// ✅ Event delegation único para TODOS los botones de acción en la tabla
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('.btn-accion');
  if (!btn || btn.disabled) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const estado = btn.dataset.estado;

  try {
    if (action === 'ver') {
      await verDetalle(id);
    } else if (action === 'pagado') {
      await marcarPagado(id, true);
    } else if (action === 'estado') {
      await cambiarEstado(id, estado);
    }
  } catch (err) {
    console.error('💥 Error en acción de tabla:', err.message);
  }
});

async function cambiarEstado(id, estado) {
  console.log(`🔄 Cambiando estado de ${id} a "${estado}"`);
  await ejecutarAccion(`/api/orders/${id}/estado`, 'PUT', { estado });
}

async function marcarPagado(id, pagado) {
  console.log(`💰 Marcando pedido ${id} como pagado`);
  await ejecutarAccion(`/api/orders/${id}/pago`, 'PUT', { pagado });
}

async function ejecutarAccion(url, method, body) {
  const token = localStorage.getItem('token');
  if (!token) return window.location.href = '/login.html';

  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
      if (res.status === 401) return localStorage.clear(), window.location.href = '/login.html';
      throw new Error(err.error || `Error ${res.status}`);
    }

    console.log('✅ Acción completada');
    cargarHistorial();
  } catch (error) {
    console.error('💥 Error en acción:', error.message);
    alert('❌ ' + error.message);
  }
}

async function verDetalle(id) {
  const token = localStorage.getItem('token');
  if (!token) return window.location.href = '/login.html';

  try {
    const res = await fetch(`/api/orders/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const order = await res.json();

    if (!res.ok) throw new Error(order.error || 'No se pudo cargar el pedido');

    const items = (order.items || []).map(item =>
      `• ${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toFixed(2)}`
    ).join('\n');

    alert(
      `Pedido #${order.numeroPedido}\n` +
      `Cliente: ${order.customerName || 'Sin nombre'}\n` +
      `Teléfono: ${order.customerPhone || '-'}\n` +
      `Tipo: ${order.tipoPedido}\n` +
      `Pagado: ${order.pagado ? 'Sí' : 'No'}\n` +
      `Estado: ${order.estado}\n` +
      `Total: $${Number(order.total || 0).toFixed(2)}\n\n` +
      `Items:\n${items || 'Sin items'}`
    );
  } catch (error) {
    console.error('💥 Error al cargar detalle:', error.message);
    alert('❌ ' + error.message);
  }
}

console.log('✅ historial.js cargado correctamente');