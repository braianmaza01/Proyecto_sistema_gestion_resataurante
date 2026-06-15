// public/js/cierre.js
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 cierre.js: DOM listo');

  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');
  const btnCargar = document.getElementById('btnCargarResumen');
  const btnGuardar = document.getElementById('btnGuardarCierre');
  const btnImprimir = document.getElementById('btnImprimirCierre');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  if (btnCargar) btnCargar.addEventListener('click', cargarResumen);
  if (btnGuardar) btnGuardar.addEventListener('click', cerrarCaja);
  if (btnImprimir) btnImprimir.addEventListener('click', imprimirCierre);

  // Cargar resumen automáticamente al iniciar
  cargarResumen();
});

// ✅ Helper seguro para obtener headers de autenticación
function getAuthHeaders() {
  const token = localStorage.getItem('token');
  if (!token) {
    localStorage.clear();
    window.location.href = '/login.html';
    return null;
  }
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

// ✅ Actualiza un elemento del DOM de forma segura
function actualizarCampo(id, valor, prefijo = '') {
  const el = document.getElementById(id);
  if (el) el.textContent = `${prefijo}${valor}`;
}

async function cargarResumen() {
  console.log('📡 Cargando resumen de cierre...');
  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    const res = await fetch('/api/orders/report/cierre', { headers });
    console.log('📥 Status:', res.status);

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return window.location.href = '/login.html';
      throw new Error(`Error del servidor: ${res.status}`);
    }

    const data = await res.json();
    console.log('✅ Datos recibidos:', data);

    actualizarCampo('totalVentas', Number(data.totalVentas || 0).toFixed(2), '$');
    actualizarCampo('totalDelivery', Number(data.totalDelivery || 0).toFixed(2), '$');
    actualizarCampo('pedidosTotales', data.pedidosTotales ?? 0);
    actualizarCampo('pedidosPagados', data.pedidosPagados ?? 0);
    actualizarCampo('pedidosPendientes', data.pedidosPendientes ?? 0);
    actualizarCampo('pedidosCancelados', data.pedidosCancelados ?? 0);
    actualizarCampo('totalGastosHoy', Number(data.totalGastosHoy || 0).toFixed(2), '$'); // ✅ Nueva
    actualizarCampo('gananciaNeta', Number(data.gananciaNeta || 0).toFixed(2), '$');     // ✅ Nueva
  } catch (error) {
    console.error('💥 Error cargando resumen:', error.message);
    alert('❌ Error al cargar el resumen: ' + error.message);
  }
}

async function cerrarCaja() {
  const turno = document.getElementById('turno')?.value || 'dia';
  const observaciones = document.getElementById('observaciones')?.value.trim() || '';

  if (!confirm('¿Guardar cierre y eliminar pedidos históricos?')) return;

  const headers = getAuthHeaders();
  if (!headers) return;

  try {
    // 1️⃣ Guardar el cierre
    console.log('📤 Guardando cierre...');
    const resCierre = await fetch('/api/orders/close-day', {
      method: 'POST',
      headers,
      body: JSON.stringify({ turno, observaciones })
    });

    if (!resCierre.ok) {
      const err = await resCierre.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(err.error || `Error al guardar cierre: ${resCierre.status}`);
    }
    console.log('✅ Cierre guardado correctamente');

    // 2️⃣ Eliminar pedidos históricos (si falla, no bloqueamos el flujo)
    console.log('🗑️ Limpiando pedidos históricos...');
    const resDelete = await fetch('/api/orders/close-day', { method: 'DELETE', headers });
    if (resDelete.ok) {
      const delData = await resDelete.json();
      console.log(`🗑️ Pedidos eliminados: ${delData.deletedCount}`);
    } else {
      console.warn('⚠️ Limpieza fallida, pero el cierre ya se guardó');
    }

    // 3️⃣ Feedback y recarga
    alert('✅ Cierre guardado correctamente.');
    cargarResumen();
    document.getElementById('observaciones').value = ''; // Limpiar campo
  } catch (error) {
    console.error('💥 Error en cierre de caja:', error.message);
    alert('❌ ' + error.message);
  }
}

async function imprimirCierre() {
  // Sincronizar datos visibles con el bloque imprimible
  actualizarCampo('impTotalVentas', document.getElementById('totalVentas')?.textContent || '0.00');
  actualizarCampo('impTotalDelivery', document.getElementById('totalDelivery')?.textContent || '0.00');
  actualizarCampo('impPedidosTotales', document.getElementById('pedidosTotales')?.textContent || '0');
  actualizarCampo('impPedidosPagados', document.getElementById('pedidosPagados')?.textContent || '0');
  actualizarCampo('impPedidosPendientes', document.getElementById('pedidosPendientes')?.textContent || '0');
  actualizarCampo('impPedidosCancelados', document.getElementById('pedidosCancelados')?.textContent || '0');
  actualizarCampo('impTotalGastosHoy', document.getElementById('totalGastosHoy')?.textContent || '0.00');
  actualizarCampo('impGananciaNeta', document.getElementById('gananciaNeta')?.textContent || '0.00');

  // Completar turno y observaciones
  const impTurno = document.getElementById('impTurno');
  const impObs = document.getElementById('impObservaciones');
  if (impTurno) impTurno.textContent = document.getElementById('turno')?.value || '-';
  if (impObs) impObs.textContent = document.getElementById('observaciones')?.value || '-';

  // Fecha actual
  const impFecha = document.getElementById('impFechaPie');
  if (impFecha) impFecha.textContent = new Date().toLocaleDateString('es-AR');

  // Disparar impresión (el CSS @media print se encarga de mostrar solo el informe)
  window.print();
}

console.log('✅ cierre.js cargado correctamente');