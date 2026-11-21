const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function loginAdmin(usuario, password) {
  const res = await fetch(`${BASE_URL}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, password }),
  });
  return res.json();
}

export async function getCitas(token) {
  const res = await fetch(`${BASE_URL}/admin/citas`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export async function cambiarEstado(
  radicado,
  estado,
  token,
  observacion = null
) {
  const res = await fetch(`${BASE_URL}/citas/${radicado}/estado`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ estado, observacion }),
  });
  return res.json();
}

export async function cambiarEstadoForzado(
  radicado,
  estado,
  token,
  observacion = null
) {
  const res = await fetch(`${BASE_URL}/citas/${radicado}/estado`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ estado, forzar: true, observacion }),
  });
  return res.json();
}

export async function descargarExcel(token) {
  const res = await fetch(`${BASE_URL}/admin/exportar`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('No se pudo generar el archivo');
  return res.blob();
}

export async function verOrdenMedica(radicado, token) {
  const res = await fetch(`${BASE_URL}/citas/${radicado}/orden`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('No se pudo abrir la orden');
  return res.blob();
}
