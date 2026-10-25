const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Auth
export async function obtenerToken(documento) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documento }),
  });
  return res.json();
}

export async function enviarSolicitud(
  respuestas,
  archivo,
  prioridad,
  radicado,
  dias
) {
  const token = sessionStorage.getItem('sivfi_token');

  const formData = new FormData();
  formData.append('documento', respuestas.documento);
  formData.append('nombre', respuestas.nombre);
  formData.append(
    'especialidad',
    respuestas.especialidadManual || respuestas.especialidad
  );
  formData.append('dolor', respuestas.dolor);
  formData.append('tiempo', respuestas.tiempo);
  formData.append('limitacion', respuestas.limitacion);
  formData.append('edad', respuestas.edad);
  formData.append('reagenda', respuestas.reagenda);
  formData.append('espera', respuestas.espera);
  formData.append('prioridad', prioridad);
  formData.append('radicado', radicado);
  formData.append('dias', dias);
  formData.append('correo', respuestas.correo || 'no');

  if (archivo) formData.append('ordenMedica', archivo);

  const res = await fetch(`${BASE_URL}/citas`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  return res.json();
}

export async function consultarEstado(radicado) {
  const token = sessionStorage.getItem('sivfi_token');

  const res = await fetch(`${BASE_URL}/citas/${radicado}?t=${Date.now()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export async function cancelarCita(radicado) {
  const token = sessionStorage.getItem('sivfi_token');

  const res = await fetch(`${BASE_URL}/citas/${radicado}/cancelar`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export async function obtenerPaciente(documento, token) {
  const res = await fetch(`${BASE_URL}/auth/paciente/${documento}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}
