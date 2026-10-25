import { useState, useEffect, useRef } from 'react';
import { getCitas, cambiarEstado, cambiarEstadoForzado } from '../services/api';

// URL base inteligente: usa la variable de entorno de Vercel/Render, o localhost si estás probando en tu PC
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const COLORES_PRIORIDAD = {
  Alta: { bg: '#FAECE7', color: '#993C1D' },
  Media: { bg: '#FAEEDA', color: '#854F0B' },
  Baja: { bg: '#EAF3DE', color: '#3B6D11' },
};

const COLORES_ESTADO = {
  Solicitada: { bg: '#EEF2FF', color: '#3730A3' },
  Priorizada: { bg: '#FEF9C3', color: '#854D0E' },
  Asignada: { bg: '#DCFCE7', color: '#166534' },
  Atendida: { bg: '#F0FDF4', color: '#15803D' },
  Cancelada: { bg: '#FEE2E2', color: '#991B1B' },
};

export default function Dashboard({ token, onCerrar }) {
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [citaSeleccionada, setCitaSeleccionada] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [modalSinCorreo, setModalSinCorreo] = useState(null);
  const [modalObservacion, setModalObservacion] = useState(null);
  const [observacionTexto, setObservacionTexto] = useState('');
  const detalleRef = useRef(null);

  useEffect(() => {
    cargarCitas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cargarCitas() {
    setCargando(true);
    try {
      const data = await getCitas(token);
      if (data.ok) setCitas(data.citas);
    } catch {
      console.error('Error cargando citas');
    }
    setCargando(false);
  }

  async function handleCambiarEstado(radicado, estado) {
    if (estado === 'Cancelada') {
      setObservacionTexto('');
      setModalObservacion({ radicado, estado });
      return;
    }
    ejecutarCambioEstado(radicado, estado, null);
  }

  async function ejecutarCambioEstado(radicado, estado, observacion) {
    setCambiandoEstado(true);
    try {
      const data = await cambiarEstado(radicado, estado, token, observacion);

      if (data.sinCorreo) {
        setModalSinCorreo({ radicado, estado, observacion });
        setCambiandoEstado(false);
        return;
      }

      if (data.ok) {
        await cargarCitas();
        setCitaSeleccionada((prev) => (prev ? { ...prev, estado } : null));
      }
    } catch {
      console.error('Error cambiando estado');
    }
    setCambiandoEstado(false);
  }

  async function confirmarSinCorreo() {
    const { radicado, estado, observacion } = modalSinCorreo;
    setModalSinCorreo(null);
    setCambiandoEstado(true);
    try {
      const data = await cambiarEstadoForzado(
        radicado,
        estado,
        token,
        observacion
      );
      if (data.ok) {
        await cargarCitas();
        setCitaSeleccionada((prev) => (prev ? { ...prev, estado } : null));
      }
    } catch {
      console.error('Error forzando estado');
    }
    setCambiandoEstado(false);
  }

  async function exportarDatos() {
    try {
      // 🌟 CORREGIDO: Usa la URL dinámica en lugar de localhost fijo
      const res = await fetch(`${API_URL}/api/admin/exportar`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.datos) return;

      const headers = [
        'Participante', 'Especialidad', 'Dolor', 'Tiempo síntomas', 'Limitación',
        'Grupo prioritario', 'Reagendamiento', 'Espera prolongada', 'Puntaje',
        'Clasificación', 'Radicado', 'Estado', 'Fecha', 'Correo', 'Flujo completado',
      ];

      const filas = data.datos.map((d) =>
        [
          d.participante, d.especialidad, d.dolor, d.tiempo, d.limitacion,
          d.edad, d.reagenda, d.espera, calcularPuntaje(d), d.prioridad,
          d.radicado, d.estado, d.fecha, d.correo, d.flujoCompletado,
        ]
          .map((v) => `"${v}"`)
          .join(',')
      );

      const csv = [headers.join(','), ...filas].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'simulacion_sivfi.csv';
      a.click();
    } catch (error) {
      console.error('Error al exportar datos:', error);
    }
  }

  function calcularPuntaje(d) {
    let p = 0;
    const dolorMap = {
      '1 — Sin dolor': 0,
      '2 — Leve': 1,
      '3 — Moderado': 2,
      '4 — Fuerte': 3,
      '5 — Insoportable': 4,
    };
    p += dolorMap[d.dolor] ?? 0;
    if (d.tiempo === 'Más de 3 semanas') p += 3;
    else if (d.tiempo === 'Entre 1 y 3 semanas') p += 2;
    else p += 1;
    if (d.limitacion === 'Sí') p += 3;
    if (d.edad === 'Sí — adulto mayor o con discapacidad') p += 2;
    if (d.reagenda === 'Sí, ya me cancelaron o no me asignaron') p += 2;
    if (d.espera === 'Sí') p += 2;
    return p;
  }

  const estadosSiguientes = {
    Solicitada: ['Priorizada', 'Cancelada'],
    Priorizada: ['Asignada', 'Cancelada'],
    Asignada: ['Atendida', 'Cancelada'],
    Atendida: [],
    Cancelada: [],
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f0f4f2',
        fontFamily: "'Segoe UI', sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: '#0F6E56',
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0F6E56"
              strokeWidth="2.5"
            >
              <path d="M9 12h6M12 9v6M12 2a10 10 0 100 20A10 10 0 0012 2z" />
            </svg>
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: '600', fontSize: '15px' }}>
              SaludBot Admin
            </div>
            <div style={{ color: '#a8dfcc', fontSize: '12px' }}>
              Panel de gestión de citas
            </div>
          </div>
        </div>
        <button
          onClick={onCerrar}
          style={{
            padding: '7px 14px',
            borderRadius: '8px',
            background: 'rgba(255,255,255,0.15)',
            border: 'none',
            color: '#fff',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          Cerrar sesión
        </button>
      </div>

      <div
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: window.innerWidth <= 768 ? 'column' : 'row',
          gap: '20px',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        {/* Lista de citas */}
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
            }}
          >
            <h2
              style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a1a' }}
            >
              Citas ({citas.length})
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={exportarDatos}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #0F6E56',
                  background: '#fff',
                  color: '#0F6E56',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                📎 Exportar CSV
              </button>
              <button
                onClick={cargarCitas}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #0F6E56',
                  background: '#fff',
                  color: '#0F6E56',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                🔃 Actualizar
              </button>
            </div>
          </div>
          {cargando ? (
            <p style={{ color: '#666', fontSize: '14px' }}>Cargando citas...</p>
          ) : citas.length === 0 ? (
            <p style={{ color: '#666', fontSize: '14px' }}>
              No hay citas registradas.
            </p>
          ) : (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              {citas.map((cita) => (
                <div
                  key={cita._id}
                  onClick={() => {
                    setCitaSeleccionada(cita);
                    setTimeout(() => {
                      detalleRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }, 100);
                  }}
                  style={{
                    background:
                      citaSeleccionada?._id === cita._id ? '#E8F5F0' : '#fff',
                    border:
                      citaSeleccionada?._id === cita._id
                        ? '1.5px solid #0F6E56'
                        : '1px solid #e2e8e5',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '12px',
                        color: '#0F6E56',
                        fontWeight: '600',
                      }}
                    >
                      {cita.radicado}
                    </span>
                    <span
                      style={{
                        padding: '2px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        background:
                          COLORES_PRIORIDAD[cita.prioridad]?.bg || '#f0f0f0',
                        color:
                          COLORES_PRIORIDAD[cita.prioridad]?.color || '#333',
                      }}
                    >
                      {cita.prioridad}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#1a1a1a',
                      marginBottom: '4px',
                    }}
                  >
                    {cita.nombre}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ fontSize: '13px', color: '#666' }}>
                      {cita.especialidad}
                    </span>
                    <span
                      style={{
                        padding: '2px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '500',
                        background:
                          COLORES_ESTADO[cita.estado]?.bg || '#f0f0f0',
                        color: COLORES_ESTADO[cita.estado]?.color || '#333',
                      }}
                    >
                      {cita.estado}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detalle de cita */}
        {citaSeleccionada && (
          <div
            ref={detalleRef}
            style={{
              width: window.innerWidth <= 768 ? '100%' : '340px',
              background: '#fff',
              borderRadius: '16px',
              border: '1px solid #e2e8e5',
              padding: '20px',
              height: 'fit-content',
              position: window.innerWidth <= 768 ? 'relative' : 'sticky',
              top: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
              }}
            >
              <h3
                style={{
                  fontSize: '15px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                }}
              >
                Detalle de cita
              </h3>
              <button
                onClick={() => setCitaSeleccionada(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '18px',
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                fontSize: '13px',
              }}
            >
              {[
                ['Radicado', citaSeleccionada.radicado, true],
                ['Documento', citaSeleccionada.documento],
                ['Paciente', citaSeleccionada.nombre],
                ['Especialidad', citaSeleccionada.especialidad],
                ['Dolor', citaSeleccionada.dolor],
                ['Tiempo síntomas', citaSeleccionada.tiempo],
                ['Limitación', citaSeleccionada.limitacion],
                ['Grupo prioritario', citaSeleccionada.edad],
                ['Reagendamiento', citaSeleccionada.reagenda],
                ['Espera prolongada', citaSeleccionada.espera],
              ].map(([label, valor, mono]) => (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <span style={{ color: '#666', flexShrink: 0 }}>{label}</span>
                  <span
                    style={{
                      fontWeight: '500',
                      textAlign: 'right',
                      fontFamily: mono ? 'monospace' : 'inherit',
                      color: mono ? '#0F6E56' : '#1a1a1a',
                    }}
                  >
                    {valor}
                  </span>
                </div>
              ))}

              {/* Prioridad y estado */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '4px',
                }}
              >
                <span style={{ color: '#666' }}>Prioridad</span>
                <span
                  style={{
                    padding: '2px 10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '600',
                    background:
                      COLORES_PRIORIDAD[citaSeleccionada.prioridad]?.bg,
                    color: COLORES_PRIORIDAD[citaSeleccionada.prioridad]?.color,
                  }}
                >
                  {citaSeleccionada.prioridad}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ color: '#666' }}>Estado actual</span>
                <span
                  style={{
                    padding: '2px 10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '500',
                    background: COLORES_ESTADO[citaSeleccionada.estado]?.bg,
                    color: COLORES_ESTADO[citaSeleccionada.estado]?.color,
                  }}
                >
                  {citaSeleccionada.estado}
                </span>
              </div>

              {/* Orden médica */}
              {citaSeleccionada.ordenMedica && (
                <a
                  // 🌟 CORREGIDO: Usa la URL dinámica para ver los PDFs en producción
                  href={`${import.meta.env.VITE_API_URL?.replace('/api', '')}/uploads/${citaSeleccionada.ordenMedica}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'block',
                    marginTop: '4px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: '#f8faf9',
                    border: '1px solid #e2e8e5',
                    color: '#0F6E56',
                    fontSize: '13px',
                    textDecoration: 'none',
                    textAlign: 'center',
                  }}
                >
                  📎 Ver orden médica PDF
                </a>
              )}

              {/* Cambiar estado */}
              {estadosSiguientes[citaSeleccionada.estado]?.length > 0 && (
                <div style={{ marginTop: '8px' }}>
                  <p style={{ color: '#666', marginBottom: '8px' }}>
                    Cambiar estado:
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    {estadosSiguientes[citaSeleccionada.estado].map((est) => (
                      <button
                        key={est}
                        onClick={() =>
                          handleCambiarEstado(citaSeleccionada.radicado, est)
                        }
                        disabled={cambiandoEstado}
                        style={{
                          padding: '8px',
                          borderRadius: '8px',
                          border: 'none',
                          background:
                            est === 'Cancelada' ? '#FEE2E2' : '#0F6E56',
                          color: est === 'Cancelada' ? '#991B1B' : '#fff',
                          fontSize: '13px',
                          cursor: 'pointer',
                          fontWeight: '500',
                        }}
                      >
                        {cambiandoEstado
                          ? 'Actualizando...'
                          : `Marcar como ${est}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal observación cancelación */}
      {modalObservacion && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '380px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: '#FAECE7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#993C1D"
                strokeWidth="2"
              >
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <h3
              style={{
                fontSize: '16px',
                fontWeight: '600',
                color: '#1a1a1a',
                marginBottom: '8px',
              }}
            >
              Cancelar cita
            </h3>
            <p
              style={{
                fontSize: '13px',
                color: '#666',
                marginBottom: '4px',
                lineHeight: '1.5',
              }}
            >
              Indica el motivo de cancelación. Esta observación será enviada al
              paciente por correo como parte del registro de trazabilidad de su
              cita.
            </p>
            <textarea
              value={observacionTexto}
              onChange={(e) => setObservacionTexto(e.target.value)}
              placeholder="Ej: Cita cancelada por falta de disponibilidad del especialista. Se reagendará en los próximos días."
              rows={4}
              style={{
                width: '100%',
                marginTop: '12px',
                marginBottom: '16px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid #d1d9d5',
                fontSize: '13px',
                resize: 'none',
                outline: 'none',
                boxSizing: 'border-box',
                fontFamily: 'inherit',
                lineHeight: '1.5',
              }}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setModalObservacion(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid #d1d9d5',
                  background: '#fff',
                  color: '#1a1a1a',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const { radicado, estado } = modalObservacion;
                  setModalObservacion(null);
                  ejecutarCambioEstado(
                    radicado,
                    estado,
                    observacionTexto || null
                  );
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#993C1D',
                  color: '#fff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  fontWeight: '500',
                }}
              >
                Confirmar cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal sin correo */}
      {modalSinCorreo && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '360px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: '#FAEEDA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#854F0B"
                strokeWidth="2"
              >
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
              </svg>
            </div>
            <h3
              style={{
                fontSize: '16px',
                fontWeight: '600',
                color: '#1a1a1a',
                marginBottom: '8px',
              }}
            >
              Usuario sin correo registrado
            </h3>
            <p
              style={{
                fontSize: '13px',
                color: '#666',
                marginBottom: '8px',
                lineHeight: '1.5',
              }}
            >
              Este paciente no proporcionó una dirección de correo al registrar
              su solicitud.
            </p>
            <p
              style={{
                fontSize: '13px',
                color: '#666',
                marginBottom: '20px',
                lineHeight: '1.5',
              }}
            >
              Si continúas, el estado se actualizará a{' '}
              <strong style={{ color: '#0F6E56' }}>
                {modalSinCorreo.estado}
              </strong>{' '}
              pero el paciente <strong>no recibirá notificación</strong>.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setModalSinCorreo(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid #d1d9d5',
                  background: '#fff',
                  color: '#1a1a1a',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={confirmarSinCorreo}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0F6E56',
                  color: '#fff',
                  fontSize: '14px',
                  cursor: 'pointer',
                  fontWeight: '500',
                }}
              >
                Continuar de todas formas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
