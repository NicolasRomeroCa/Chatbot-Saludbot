export function calcularPrioridad(respuestas) {
  let puntaje = 0;

  // Dolor — escala 1 a 5
  const dolorMap = {
    '1 — Sin dolor': 0,
    '2 — Leve': 1,
    '3 — Moderado': 2,
    '4 — Fuerte': 3,
    '5 — Insoportable': 4,
  };
  puntaje += dolorMap[respuestas.dolor] ?? 0;

  // Tiempo con síntomas
  if (respuestas.tiempo === 'Más de 3 semanas') puntaje += 3;
  else if (respuestas.tiempo === 'Entre 1 y 3 semanas') puntaje += 2;
  else puntaje += 1;

  // Limitación funcional
  if (respuestas.limitacion === 'Sí') puntaje += 3;

  // Edad prioritaria
  if (respuestas.edad === 'Sí — adulto mayor o con discapacidad') puntaje += 2;

  // Reagendamiento
  if (respuestas.reagenda === 'Sí, ya me cancelaron o no me asignaron')
    puntaje += 2;

  // Espera prolongada
  if (respuestas.espera === 'Sí') puntaje += 2;

  // Clasificación
  if (puntaje >= 11) return { nivel: 'Alta', dias: 'máximo 3 días', puntaje };
  if (puntaje >= 6) return { nivel: 'Media', dias: 'máximo 15 días', puntaje };
  return { nivel: 'Baja', dias: 'máximo 30 días', puntaje };
}

export function generarRadicado(especialidad) {
  const prefijos = {
    Cardiología: 'CAR',
    Ortopedia: 'ORT',
    Neurología: 'NEU',
    'Medicina interna': 'MED',
    Ginecología: 'GIN',
  };
  const prefijo = prefijos[especialidad] || 'GEN';
  const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${prefijo}-${fecha}-${random}`;
}
