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

document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 cierre.js: DOM cargado');
  
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  const btnCargar = document.getElementById('btnCargarResumen');
  const btnGuardar = document.getElementById('btnGuardarCierre');
  const btnImprimirCierre = document.getElementById('btnImprimirCierre');

  if (btnCargar) btnCargar.addEventListener('click', cargarResumen);
  if (btnGuardar) btnGuardar.addEventListener('click', cerrarCaja);

  if (btnImprimirCierre) {
    btnImprimirCierre.addEventListener('click', () => {
      generarInformeCierre();
      const informe = document.getElementById('informeCierre');
      if (informe) {
        informe.style.display = 'block';
        window.print();
      }
    });
  }

  // Cargar resumen automáticamente al iniciar
  cargarResumen();
});

// ✅ Función para generar el informe (para imprimir)
function generarInformeCierre() {
  console.log('🖨️ Generando informe para imprimir...');
  
  const totalVentas = document.getElementById('totalVentas')?.textContent || '0.00';
  const totalDelivery = document.getElementById('totalDelivery')?.textContent || '0.00';
  const pedidosTotales = document.getElementById('pedidosTotales')?.textContent || '0';
  const pedidosPagados = document.getElementById('pedidosPagados')?.textContent || '0';
  const pedidosPendientes = document.getElementById('pedidosPendientes')?.textContent || '0';
  const pedidosCancelados = document.getElementById('pedidosCancelados')?.textContent || '0';

  // Actualizar elementos del informe imprimible
  const ids = {
    'impTotalVentas': totalVentas,
    'impTotalDelivery': totalDelivery,
    'impPedidosTotales': pedidosTotales,
    'impPedidosPagados': pedidosPagados,
    'impPedidosPendientes': pedidosPendientes,
    'impPedidosCancelados': pedidosCancelados
  };

  Object.entries(ids).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
    else console.warn(`⚠️ Elemento #${id} no encontrado para imprimir`);
  });
}

// ✅ Cargar resumen de cierre - CORREGIDO
async function cargarResumen() {
  console.log('🔄 Cargando resumen de cierre...');
  
  if (!requireAuth()) {
    console.warn('⚠️ requireAuth() falló');
    return;
  }

  try {
    const headers = getHeaders();
    console.log('🔐 Headers:', headers);

    // ✅ Endpoint correcto según tu controller
    const res = await fetch('/api/orders/report/cierre', { headers });
    console.log('📡 Status /api/orders/report/cierre:', res.status);

    if (!res.ok) {
      handleUnauthorized(res.status);
      
      if (res.status === 404) {
        console.error('❌ Endpoint /api/orders/report/cierre no encontrado');
        mostrarErrorEnUI('La ruta de reporte no está disponible');
      } else if (res.status === 401) {
        console.error('❌ Token inválido o expirado');
        mostrarErrorEnUI('Sesión expirada');
      } else {
        const errorData = await res.json().catch(() => ({}));
        console.error('❌ Error del servidor:', errorData);
        mostrarErrorEnUI(`Error: ${errorData.error || res.statusText}`);
      }
      return;
    }

    const data = await res.json();
    console.log('📊 Datos recibidos:', data);

    // ✅ Actualizar cada campo con validación de existencia
    actualizarCampo('totalVentas', Number(data.totalVentas || 0).toFixed(2), '$');
    actualizarCampo('totalDelivery', Number(data.totalDelivery || 0).toFixed(2), '$');
    actualizarCampo('pedidosTotales', data.pedidosTotales ?? 0, '');
    actualizarCampo('pedidosPagados', data.pedidosPagados ?? 0, '');
    actualizarCampo('pedidosPendientes', data.pedidosPendientes ?? 0, '');
    actualizarCampo('pedidosCancelados', data.pedidosCancelados ?? 0, '');

    console.log('✅ Resumen actualizado correctamente');
    
  } catch (error) {
    console.error('💥 Error cargando resumen:', error);
    mostrarErrorEnUI('Error de conexión: ' + error.message);
  }
}

// ✅ Helper para actualizar campos del DOM de forma segura
function actualizarCampo(elementId, value, prefix = '') {
  const el = document.getElementById(elementId);
  if (el) {
    el.textContent = `${prefix}${value}`;
    console.log(`✏️ Actualizado #${elementId}: ${prefix}${value}`);
  } else {
    console.warn(`⚠️ Elemento #${elementId} no encontrado en el HTML`);
  }
}

// ✅ Helper para mostrar errores en la UI
function mostrarErrorEnUI(mensaje) {
  // Intentar mostrar en un elemento de error si existe
  const errorEl = document.getElementById('cierreError') || document.getElementById('errorMessage');
  if (errorEl) {
    errorEl.textContent = mensaje;
    errorEl.style.display = 'block';
    errorEl.style.color = '#e74c3c';
    errorEl.style.fontWeight = 'bold';
  } else {
    // Fallback: alert si no hay elemento de error
    alert('⚠️ ' + mensaje);
  }
}

// ✅ Cerrar caja y borrar pedidos - CORREGIDO
async function cerrarCaja() {
  console.log('🔒 Iniciando cierre de caja...');
  
  if (!requireAuth()) return;

  const turno = document.getElementById('turno')?.value || 'dia';
  const observaciones = document.getElementById('observaciones')?.value || '';

  if (!confirm('¿Querés guardar el cierre y borrar todos los pedidos?')) return;

  try {
    const headers = getHeaders();

    // 1️⃣ Guardar el cierre
    console.log('📤 POST /api/orders/close-day');
    const resCierre = await fetch('/api/orders/close-day', {
      method: 'POST',
      headers,
      body: JSON.stringify({ turno, observaciones })
    });

    const dataCierre = await resCierre.json();
    if (!resCierre.ok) {
      console.error('❌ Error al guardar cierre:', dataCierre);
      return alert(dataCierre.error || 'No se pudo guardar el cierre');
    }
    console.log('✅ Cierre guardado:', dataCierre);

    // 2️⃣ Eliminar pedidos cerrados
    console.log('🗑️ DELETE /api/orders/close-day');
    const resDelete = await fetch('/api/orders/close-day', {
      method: 'DELETE',
      headers
    });

    const dataDelete = await resDelete.json();
    if (!resDelete.ok) {
      console.warn('⚠️ Cierre guardado, pero no se pudieron borrar pedidos:', dataDelete);
      return alert(`Cierre guardado, pero no se pudieron borrar los pedidos: ${dataDelete.error || ''}`);
    }
    console.log('✅ Pedidos eliminados:', dataDelete.deletedCount);

    // 3️⃣ Feedback y recarga
    alert(`✅ Cierre guardado y pedidos eliminados.\n🗑️ Pedidos borrados: ${dataDelete.deletedCount}`);
    await cargarResumen();
    
  } catch (error) {
    console.error('💥 Error en cierre de caja:', error);
    alert('Error de conexión: ' + error.message);
  }
}

console.log('✅ cierre.js cargado correctamente');