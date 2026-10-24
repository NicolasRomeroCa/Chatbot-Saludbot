export const flujoSolicitud = [
  {
    id: 'documento',
    pregunta: '¿Cuál es tu número de documento de identidad?',
    tipo: 'input',
  },
  {
    id: 'nombre',
    pregunta: '¿Cuál es tu nombre completo?',
    tipo: 'input',
  },
  {
    id: 'ordenMedica',
    pregunta:
      '📎 Adjunta tu orden médica en formato PDF para continuar.\n Sin ella no es posible procesar tu solicitud.',
    tipo: 'archivo',
  },
  {
    id: 'especialidad',
    pregunta: 'Orden recibida ✅\n¿Con qué especialista necesitas la cita?',
    tipo: 'opciones',
    opciones: [
      'Cardiología',
      'Ortopedia',
      'Neurología',
      'Medicina interna',
      'Ginecología',
      'Otra especialidad',
    ],
  },
  {
    id: 'especialidadManual',
    pregunta: '¿Cuál es la especialidad que necesitas?',
    tipo: 'input',
    soloSi: { id: 'especialidad', valor: 'Otra especialidad' },
  },
  {
    id: 'dolor',
    pregunta:
      '¿Cómo describes la intensidad de tu dolor o malestar? Selecciona en la escala:',
    tipo: 'opciones',
    opciones: [
      '1 Sin dolor',
      '2 Leve',
      '3 Moderado',
      '4 Fuerte',
      '5 Insoportable',
    ],
  },
  {
    id: 'tiempo',
    pregunta: '¿Hace cuánto tiempo tienes estos síntomas?',
    tipo: 'opciones',
    opciones: ['Menos de 1 semana', 'Entre 1 y 3 semanas', 'Más de 3 semanas'],
  },
  {
    id: 'limitacion',
    pregunta: '¿Los síntomas limitan tus actividades del día a día?',
    tipo: 'opciones',
    opciones: ['No', 'Sí'],
  },
  {
    id: 'edad',
    pregunta: '¿Perteneces a un grupo de atención prioritaria?',
    tipo: 'opciones',
    opciones: ['No', 'Sí — adulto mayor o con discapacidad'],
  },
  {
    id: 'reagenda',
    pregunta:
      '¿Esta solicitud es porque una cita anterior fue cancelada o nunca asignada?',
    tipo: 'opciones',
    opciones: ['No, es primera vez', 'Sí, ya me cancelaron o no me asignaron'],
  },
  {
    id: 'espera',
    pregunta: '¿Llevas más de 20 días esperando que te asignen esta cita?',
    tipo: 'opciones',
    opciones: ['No', 'Sí'],
  },
  {
    id: 'correo',
    pregunta:
      '📧 ¿A qué correo electrónico enviamos el resumen de tu cita? (opcional — escribe "no" para omitir)',
    tipo: 'input',
  },
];

export const flujoConsulta = [
  {
    id: 'documento',
    pregunta: '¿Cuál es tu número de documento de identidad?',
    tipo: 'input',
  },
  {
    id: 'radicado',
    pregunta:
      '¿Cuál es tu código de radicado? (Ejemplo: ORD-NEU-20260501-1234)',
    tipo: 'input',
  },
];
