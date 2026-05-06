document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navList = document.getElementById('navList');

  if (hamburger && navList) {
    hamburger.addEventListener('click', () => navList.classList.toggle('active'));
  }

  const btnCargar = document.getElementById('btnCargarResumen');
  const btnGuardar = document.getElementById('btnGuardarCierre');

  if (btnCargar) btnCargar.addEventListener('click', cargarResumen);
  if (btnGuardar) btnGuardar.addEventListener('click', cerrarCaja);

  cargarResumen();
});

async function cargarResumen() {
  try {
    const res = await fetch('/api/orders/report/cierre');
    const data = await res.json();

    if (!res.ok) return alert(data.error || 'No se pudo cargar el resumen');

    document.getElementById('totalVentas').textContent = Number(data.totalVentas || 0).toFixed(2);
    document.getElementById('totalDelivery').textContent = Number(data.totalDelivery || 0).toFixed(2);
    document.getElementById('pedidosTotales').textContent = data.pedidosTotales ?? 0;
    document.getElementById('pedidosPagados').textContent = data.pedidosPagados ?? 0;
    document.getElementById('pedidosPendientes').textContent = data.pedidosPendientes ?? 0;
  } catch (error) {
    alert('Error de conexión');
  }
}

async function cerrarCaja() {
  const turno = document.getElementById('turno')?.value || 'dia';
  const observaciones = document.getElementById('observaciones')?.value || '';

  if (!confirm('¿Querés guardar el cierre y borrar todos los pedidos?')) return;

  try {
    const resCierre = await fetch('/api/orders/close-day', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ turno, observaciones })
    });
    const dataCierre = await resCierre.json();
    if (!resCierre.ok) return alert(dataCierre.error || 'No se pudo guardar el cierre');

    const resDelete = await fetch('/api/orders/close-day', { method: 'DELETE' });
    const dataDelete = await resDelete.json();
    if (!resDelete.ok) return alert(dataDelete.error || 'Cierre guardado, pero no se pudieron borrar los pedidos');

    alert(`Cierre guardado y pedidos eliminados.\nPedidos borrados: ${dataDelete.deletedCount}`);
    await cargarResumen();
  } catch (error) {
    alert('Error de conexión');
  }
}