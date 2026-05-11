// ✅ ACCESO SEGURO A auth.service (evita errores de declaración duplicada)
function getHeaders() {
  return window.authService?.getHeaders?.() || { 'Content-Type': 'application/json' };
}

function handleUnauthorized(status) {
  return window.authService?.handleUnauthorized?.(status);
}

function requireAuth() {
  return window.authService?.requireAuth?.() ?? true;
}

let pedidos = [];

// ✅ Cargar historial con debug
async function cargarHistorial() {
  console.log('🔄 Cargando historial de pedidos...');
  
  if (!requireAuth()) {
    console.warn('⚠️ requireAuth() falló');
    return;
  }

  try {
    const headers = getHeaders();
    const tipo = document.getElementById('filtroTipo')?.value || 'todos';
    const estado = document.getElementById('filtroEstado')?.value || 'todos';

    // Construimos la URL con los filtros
    let url = '/api/orders';
    const params = new URLSearchParams();
    if (tipo !== 'todos') params.append('tipoPedido', tipo);
    if (estado !== 'todos') params.append('estado', estado);

    if (params.toString()) {
      url += '?' + params.toString();
    }

    console.log('🔗 Fetching:', url);
    console.log('🔐 Headers:', headers);

    const res = await fetch(url, { headers });
    console.log('📡 Status:', res.status);

    if (!res.ok) {
      handleUnauthorized(res.status);
      if (res.status === 404) {
        console.error('❌ Endpoint /api/orders no encontrado. Revisá routes/orders.js');
        renderHistorial('Error: La ruta de pedidos no está disponible');
      } else if (res.status === 401) {
        console.error('❌ Token inválido o expirado');
        renderHistorial('Error: Sesión expirada');
      }
      return;
    }

    const data = await res.json();
    console.log('📦 Pedidos recibidos:', Array.isArray(data) ? data.length : 'formato inesperado', data);
    
    pedidos = Array.isArray(data) ? data : [];
    renderHistorial();
    
  } catch (error) {
    console.error('💥 Error cargando historial:', error);
    renderHistorial('Error de conexión: ' + error.message);
  }
}

// ✅ Calcula el resumen (sin pedidos cancelados)
function calcularResumen(orders) {
  const paraSuma = orders.filter(order => order.estado !== 'Cancelado');

  const totalVentas = paraSuma.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalDelivery = paraSuma
    .filter(o => o.tipoPedido === 'delivery')
    .reduce((acc, o) => acc + Number(o.deliveryFee || 0), 0);
  const pedidosPagados = paraSuma.filter(o => o.pagado).length;
  const pedidosPendientes = paraSuma.filter(o => !o.pagado).length;

  return { totalVentas, totalDelivery, pedidosPagados, pedidosPendientes };
}

// ✅ Genera el HTML del resumen
function generarResumenHTML(totalVentas, totalDelivery, pedidosPagados, pedidosPendientes) {
  return `
    <div class="form-actions">
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Total ventas</label>
        <div class="edit-mode">$${Number(totalVentas || 0).toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Ganancia delivery</label>
        <div class="edit-mode">$${Number(totalDelivery || 0).toFixed(2)}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Pedidos pagados</label>
        <div class="edit-mode">${pedidosPagados ?? 0}</div>
      </div>
      <div class="form-group" style="flex: 1; min-width: 180px;">
        <label>Pedidos pendientes</label>
        <div class="edit-mode">${pedidosPendientes ?? 0}</div>
      </div>
    </div>
  `;
}

// ✅ Crea el HTML de una fila de pedido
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
        <div style="display:flex; flex-direction:column; gap:6px; min-width:160px;">
          <button type="button" class="btn" onclick="verDetalle('${order._id}')">Ver</button>
          <button type="button" class="btn" onclick="marcarPagado('${order._id}', true)" ${isPagado || isFinal ? 'disabled' : ''}>Pagado</button>
          <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'En preparación')" ${!isPagado || isFinal || estadoActual === 'En preparación' ? 'disabled' : ''}>En prep.</button>
          <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'Listo')" ${!isPagado || isFinal || estadoActual === 'Listo' ? 'disabled' : ''}>Listo</button>
          <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'Entregado')" ${!isPagado || isFinal || estadoActual === 'Entregado' ? 'disabled' : ''}>Entregado</button>
          <button type="button" class="btn" onclick="cambiarEstado('${order._id}', 'Cancelado')" ${isFinal ? 'disabled' : ''}>Cancelar</button>
        </div>
      </td>
    </tr>
  `;
}

// ✅ Lógica de render con validaciones de elementos
function renderHistorial(message = '') {
  console.log('🎨 Renderizando historial...', message || `${pedidos?.length || 0} pedidos`);
  
  const tbody = document.getElementById('historialBody');
  const resumen = document.getElementById('resumenVentas');
  
  if (!tbody) {
    console.error('❌ No se encontró #historialBody en el HTML');
    return;
  }
  if (!resumen) {
    console.warn('⚠️ No se encontró #resumenVentas en el HTML');
  }

  const tipo = document.getElementById('filtroTipo')?.value || 'todos';
  const estado = document.getElementById('filtroEstado')?.value || 'todos';

  const filtrados = (pedidos || []).filter(order => {
    if (!order) return false;
    const okTipo = tipo === 'todos' || order.tipoPedido === tipo;
    const okEstado = estado === 'todos' || order.estado === estado;
    return okTipo && okEstado;
  });

  console.log('🔍 Filtros aplicados:', { tipo, estado, resultados: filtrados.length });

  const { totalVentas, totalDelivery, pedidosPagados, pedidosPendientes } =
    calcularResumen(filtrados);

  if (resumen) {
    resumen.innerHTML = generarResumenHTML(totalVentas, totalDelivery, pedidosPagados, pedidosPendientes);
  }

  if (message) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center">${message}</td></tr>`;
    return;
  }

  if (!filtrados.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center">No hay pedidos con esos filtros</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados.map(crearFilaPedido).join('');
  console.log('✅ Historial renderizado correctamente');
}

// ✅ Cambiar estado
async function cambiarEstado(id, estado) {
  console.log(`🔄 Cambiando estado de ${id} a "${estado}"`);
  
  if (!requireAuth()) return;

  try {
    const headers = getHeaders();

    const res = await fetch(`/api/orders/${id}/estado`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ estado })
    });

    const data = await res.json();
    if (!res.ok) {
      console.error('❌ Error al cambiar estado:', data);
      return alert(data.error || 'No se pudo cambiar el estado');
    }

    console.log('✅ Estado actualizado');
    await cargarHistorial();
  } catch (error) {
    console.error('💥 Error de conexión:', error);
    alert('Error de conexión');
  }
}

// ✅ Marcar pagado
async function marcarPagado(id, pagado) {
  console.log(`💰 Marcando pedido ${id} como ${pagado ? 'pagado' : 'pendiente'}`);
  
  if (!requireAuth()) return;

  try {
    const headers = getHeaders();

    const res = await fetch(`/api/orders/${id}/pago`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ pagado })
    });

    const data = await res.json();
    if (!res.ok) {
      console.error('❌ Error al actualizar pago:', data);
      return alert(data.error || 'No se pudo actualizar el pago');
    }

    console.log('✅ Pago actualizado');
    await cargarHistorial();
  } catch (error) {
    console.error('💥 Error de conexión:', error);
    alert('Error de conexión');
  }
}

// ✅ Ver detalle de pedido
async function verDetalle(id) {
  console.log(`🔍 Ver detalle de pedido: ${id}`);
  
  if (!requireAuth()) return;

  try {
    const headers = getHeaders();

    const res = await fetch(`/api/orders/${id}`, { headers });
    const order = await res.json();

    if (!res.ok) {
      console.error('❌ Error al cargar pedido:', order);
      return alert(order.error || 'No se pudo cargar el pedido');
    }

    const items = (order.items || []).map(item =>
      `${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toFixed(2)}`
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
    console.error('💥 Error al cargar detalle:', error);
    alert('Error de conexión');
  }
}

// ✅ Inicialización cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 historial.js: DOM cargado');
  
  // Menú hamburguesa (si existe en esta página)
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  // Filtros con cambio automático
  const filtroTipo = document.getElementById('filtroTipo');
  const filtroEstado = document.getElementById('filtroEstado');
  
  if (filtroTipo) filtroTipo.addEventListener('change', cargarHistorial);
  if (filtroEstado) filtroEstado.addEventListener('change', cargarHistorial);

  // Botón actualizar (fuerza recarga sin caché)
  const btnActualizar = document.getElementById('btnActualizar');
  if (btnActualizar) {
    btnActualizar.addEventListener('click', async () => {
      console.log('🔄 Forzando recarga de historial...');
      if (!requireAuth()) return;

      try {
        const headers = getHeaders();
        const tipo = document.getElementById('filtroTipo')?.value || 'todos';
        const estado = document.getElementById('filtroEstado')?.value || 'todos';

        const params = new URLSearchParams();
        if (tipo !== 'todos') params.append('tipoPedido', tipo);
        if (estado !== 'todos') params.append('estado', estado);
        params.append('_', Date.now()); // Cache buster

        const res = await fetch(`/api/orders?${params.toString()}`, {
          headers,
          cache: 'no-store'
        });

        if (!res.ok) {
          handleUnauthorized(res.status);
          renderHistorial('Error al actualizar');
          return;
        }

        const data = await res.json();
        pedidos = Array.isArray(data) ? data : [];
        renderHistorial();
      } catch (error) {
        console.error('💥 Error al actualizar:', error);
        renderHistorial('Error de conexión');
      }
    });
  }

  // Cargar historial inicial
  cargarHistorial();
});

console.log('✅ historial.js cargado correctamente');