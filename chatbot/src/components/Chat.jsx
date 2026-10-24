import { useState, useEffect, useRef } from 'react';
import { flujoSolicitud, flujoConsulta } from '../data/flujo';
import { calcularPrioridad, generarRadicado } from '../utils/prioridad';
import {
  enviarSolicitud,
  consultarEstado,
  obtenerToken,
  cancelarCita,
  obtenerPaciente,
} from '../services/api';

export default function Chat() {
  const [mensajes, setMensajes] = useState([]);
  const [input, setInput] = useState('');
  const [paso, setPaso] = useState(0);
  const [rama, setRama] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [esperandoInput, setEsperandoInput] = useState(false);
  const [finalizado, setFinalizado] = useState(false);
  const [esperandoArchivo, setEsperandoArchivo] = useState(false);
  const [archivoAdjunto, setArchivoAdjunto] = useState(null);
  const bottomRef = useRef(null);
  const [modalCancelar, setModalCancelar] = useState(null);

  useEffect(() => {
    agregarMensajeBot(
      '👋 Hola, soy SaludBot tu asistente virtual.\n\n¿Te ayudo a gestionar tu cita médica con alguna especialidad?\n\n¿Qué deseas hacer?',
      ['Solicitar cita', 'Consultar estado']
    );
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes]);

  function agregarMensajeBot(texto, opciones = null) {
    setMensajes((prev) => [...prev, { tipo: 'bot', texto, opciones }]);
  }

  function agregarMensajeUsuario(texto) {
    setMensajes((prev) => [...prev, { tipo: 'usuario', texto }]);
  }

  function reiniciar() {
    setInput('');
    setPaso(0);
    setRama(null);
    setRespuestas({});
    setEsperandoInput(false);
    setFinalizado(false);
    setArchivoAdjunto(null);
    setEsperandoArchivo(false);
    setTimeout(() => {
      agregarMensajeBot('👋 Hola de nuevo. ¿En qué más te puedo ayudar?', [
        'Solicitar cita',
        'Consultar estado',
      ]);
    }, 300);
  }

  function elegirOpcion(opcion, indexMensaje) {
    setMensajes((prev) =>
      prev.map((m, i) =>
        i === indexMensaje ? { ...m, opciones: null, opcionElegida: opcion } : m
      )
    );
    agregarMensajeUsuario(opcion);

    // Opciones especiales — funcionan en cualquier rama
    if (opcion === 'Sí, intentar de nuevo') {
      const pasoRadicado = flujoConsulta.findIndex((p) => p.id === 'radicado');
      setPaso(pasoRadicado);
      setFinalizado(false);
      agregarMensajeBot('¿Cuál es tu código de radicado?');
      setEsperandoInput(true);
      return;
    }

    if (opcion === 'Volver al inicio') {
      reiniciar();
      return;
    }
    if (opcion === 'Sí, necesito más ayuda') {
      bloquearMensajesAnteriores();
      setRama(null);
      setFinalizado(false);
      agregarMensajeBot('¿Con qué te puedo ayudar?', [
        'Solicitar cita',
        'Consultar estado',
      ]);
      return;
    }

    if (opcion === 'No, eso es todo') {
      bloquearMensajesAnteriores();
      setFinalizado(true);
      setMensajes((prev) => [...prev, { tipo: 'despedida' }]);
      return;
    } // Primer paso — elegir rama
    if (rama === null) {
      if (opcion === 'Solicitar cita') {
        setRama('solicitud');
        setTimeout(() => siguientePaso('solicitud', 0, {}), 400);
      } else {
        setRama('consulta');
        setTimeout(() => siguientePaso('consulta', 0, {}), 400);
      }
      return;
    }

    const flujo = rama === 'solicitud' ? flujoSolicitud : flujoConsulta;
    const preguntaActual = flujo[paso];
    const nuevasRespuestas = { ...respuestas, [preguntaActual.id]: opcion };
    setRespuestas(nuevasRespuestas);
    setTimeout(() => siguientePaso(rama, paso + 1, nuevasRespuestas), 400);
  }

  function enviarInput() {
    if (!input.trim() || !esperandoInput) return;
    const texto = input.trim();

    const flujo = rama === 'solicitud' ? flujoSolicitud : flujoConsulta;
    const preguntaActual = flujo[paso];

    if (preguntaActual.id === 'documento') {
      if (!/^\d{6,12}$/.test(texto)) {
        agregarMensajeBot(
          '⚠️ El número de documento debe contener solo dígitos (entre 6 y 12 números). Intenta de nuevo.'
        );
        return;
      }

      setInput('');
      setEsperandoInput(false);
      agregarMensajeUsuario(texto);

      const nuevasRespuestas = { ...respuestas, [preguntaActual.id]: texto };
      setRespuestas(nuevasRespuestas);

      obtenerToken(texto).then((data) => {
        if (data.ok) {
          sessionStorage.setItem('sivfi_token', data.token);
          if (rama === 'consulta') {
            obtenerPaciente(texto, data.token).then((info) => {
              const saludo =
                info.ok && info.nombre
                  ? `Hola de nuevo, ${info.nombre} 👋`
                  : 'Hola 👋';
              agregarMensajeBot(
                `${saludo}\n\n¿Cuál es tu código de radicado?\n(Ejemplo: ORD-NEU-20260501-1234)`
              );
              setEsperandoInput(true);
              setPaso(flujoConsulta.findIndex((p) => p.id === 'radicado'));
            });
            return;
          }
        }
        setTimeout(() => siguientePaso(rama, paso + 1, nuevasRespuestas), 400);
      });
      return;
    }

    setInput('');
    setEsperandoInput(false);
    agregarMensajeUsuario(texto);

    const nuevasRespuestas = { ...respuestas, [preguntaActual.id]: texto };
    setRespuestas(nuevasRespuestas);
    setTimeout(() => siguientePaso(rama, paso + 1, nuevasRespuestas), 400);
  }

  function manejarArchivo(e) {
    if (!esperandoArchivo) return;
    const archivo = e.target.files[0];
    if (!archivo) return;

    setArchivoAdjunto(archivo);
    setEsperandoArchivo(false);
    agregarMensajeUsuario(`📎 ${archivo.name}`);

    const preguntaActual = flujoSolicitud[paso];
    const nuevasRespuestas = {
      ...respuestas,
      [preguntaActual.id]: archivo.name,
    };
    setRespuestas(nuevasRespuestas);
    setTimeout(() => siguientePaso(rama, paso + 1, nuevasRespuestas), 400);
  }

  function siguientePaso(ramaActual, nuevoPaso, resp) {
    const flujo = ramaActual === 'solicitud' ? flujoSolicitud : flujoConsulta;

    let pasoReal = nuevoPaso;
    while (pasoReal < flujo.length) {
      const siguiente = flujo[pasoReal];
      if (siguiente.soloSi) {
        const { id, valor } = siguiente.soloSi;
        if (resp[id] !== valor) {
          pasoReal++;
          continue;
        }
      }
      break;
    }
    if (pasoReal >= flujo.length) {
      setPaso(pasoReal);
      if (ramaActual === 'solicitud') {
        mostrarResultado(resp).then(() => {
          setTimeout(() => {
            setFinalizado(false);
            agregarMensajeBot('¿Hay algo más en lo que pueda ayudarte?', [
              'Sí, necesito más ayuda',
              'No, eso es todo',
            ]);
          }, 800);
        });
      } else {
        mostrarEstado(resp).then((exitoso) => {
          if (!exitoso) return;
          setTimeout(() => {
            setFinalizado(false);
            agregarMensajeBot('¿Hay algo más en lo que pueda ayudarte?', [
              'Sí, necesito más ayuda',
              'No, eso es todo',
            ]);
          }, 800);
        });
      }
      return;
    }

    const siguiente = flujo[pasoReal];
    setPaso(pasoReal);

    if (siguiente.tipo === 'archivo') {
      agregarMensajeBot(siguiente.pregunta);
      setEsperandoArchivo(true);
    } else if (siguiente.tipo === 'input') {
      agregarMensajeBot(siguiente.pregunta);
      setEsperandoInput(true);
    } else {
      agregarMensajeBot(siguiente.pregunta, siguiente.opciones);
    }
  }

  async function mostrarResultado(resp) {
    const { nivel, dias } = calcularPrioridad(resp);

    const especialidadFinal =
      resp.especialidad === 'Otra especialidad'
        ? resp.especialidadManual || 'Otra'
        : resp.especialidad;

    const radicado = generarRadicado(especialidadFinal);

    const colores = {
      Alta: { bg: '#FAECE7', color: '#993C1D' },
      Media: { bg: '#FAEEDA', color: '#854F0B' },
      Baja: { bg: '#EAF3DE', color: '#3B6D11' },
    };
    const estilo = colores[nivel] ?? { bg: '#f0f0f0', color: '#333' };

    try {
      await enviarSolicitud(resp, archivoAdjunto, nivel, radicado, dias);
    } catch (err) {
      console.error('Error guardando cita:', err);
    }

    setMensajes((prev) => [
      ...prev,
      {
        tipo: 'resultado',
        radicado,
        nivel,
        dias,
        bg: estilo.bg,
        color: estilo.color,
        nombre: resp.nombre,
        especialidad: especialidadFinal,
      },
    ]);
  }

  async function mostrarEstado(resp) {
    try {
      const data = await consultarEstado(resp.radicado);

      if (!data.ok) {
        setFinalizado(false);
        agregarMensajeBot(
          '⚠️ ' + data.mensaje + '\n\n¿Deseas intentar con otro radicado?',
          ['Sí, intentar de nuevo', 'Volver al inicio']
        );
        return false; // ← indica que no terminó bien
      }

      setMensajes((prev) => [
        ...prev,
        {
          tipo: 'estado',
          radicado: resp.radicado,
          info: data.cita,
          bloqueado: false,
        },
      ]);
      return true;
    } catch {
      setFinalizado(false);
      agregarMensajeBot(
        '⚠️ Ocurrió un error al consultar. ¿Deseas intentar de nuevo?',
        ['Sí, intentar de nuevo', 'Volver al inicio']
      );
      return false;
    }
  }

  function handleCancelar(radicado) {
    setModalCancelar(radicado);
  }

  async function confirmarCancelacion() {
    const data = await cancelarCita(modalCancelar);
    setModalCancelar(null);
    if (data.ok) {
      agregarMensajeBot('✅ Tu cita ha sido cancelada exitosamente.');
    } else {
      agregarMensajeBot('⚠️ ' + data.mensaje);
    }
  }

  function bloquearMensajesAnteriores() {
    setMensajes((prev) => prev.map((m) => ({ ...m, bloqueado: true })));
  }

  return (
    <>
      {/* Mensajes */}
      <div
        style={{
          flex: 1,
          padding: '16px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          background: '#f8faf9',
        }}
      >
        {mensajes.map((m, i) => {
          if (m.tipo === 'bot')
            return (
              <div
                key={i}
                style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: '#E1F5EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: '600',
                    color: '#0F6E56',
                    flexShrink: 0,
                  }}
                >
                  CB
                </div>
                <div>
                  <div
                    style={{
                      background: '#fff',
                      border: '1px solid #e2e8e5',
                      borderRadius: '16px',
                      borderBottomLeftRadius: '4px',
                      padding: '10px 14px',
                      fontSize: '14px',
                      color: '#1a1a1a',
                      maxWidth: '280px',
                      lineHeight: '1.5',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {m.texto}
                  </div>
                  {m.opciones && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                        marginTop: '8px',
                      }}
                    >
                      {m.opciones.map((op, j) => (
                        <button
                          key={j}
                          onClick={() => elegirOpcion(op, i)}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '20px',
                            border: '1px solid #0F6E56',
                            background: '#fff',
                            color: '#0F6E56',
                            fontSize: '13px',
                            cursor: 'pointer',
                          }}
                        >
                          {op}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );

          if (m.tipo === 'usuario')
            return (
              <div
                key={i}
                style={{ display: 'flex', justifyContent: 'flex-end' }}
              >
                <div
                  style={{
                    background: '#0F6E56',
                    color: '#fff',
                    borderRadius: '16px',
                    borderBottomRightRadius: '4px',
                    padding: '10px 14px',
                    fontSize: '14px',
                    maxWidth: '280px',
                    lineHeight: '1.5',
                  }}
                >
                  {m.texto}
                </div>
              </div>
            );

          if (m.tipo === 'resultado')
            return (
              <div
                key={i}
                style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: '#E1F5EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: '600',
                    color: '#0F6E56',
                    flexShrink: 0,
                  }}
                >
                  CB
                </div>
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #e2e8e5',
                    borderRadius: '16px',
                    borderBottomLeftRadius: '4px',
                    padding: '14px',
                    maxWidth: '280px',
                  }}
                >
                  <p
                    style={{
                      fontSize: '14px',
                      color: '#1a1a1a',
                      marginBottom: '12px',
                      lineHeight: '1.5',
                    }}
                  >
                    ✅ Tu solicitud ha sido registrada,{' '}
                    <strong>{m.nombre}</strong>.
                  </p>
                  <div
                    style={{
                      background: '#f8faf9',
                      borderRadius: '10px',
                      padding: '12px',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ color: '#666', marginBottom: '2px' }}>
                      Número de radicado
                    </div>
                    <div
                      style={{
                        fontWeight: '600',
                        color: '#0F6E56',
                        fontFamily: 'monospace',
                        marginBottom: '10px',
                      }}
                    >
                      {m.radicado}
                    </div>
                    <div style={{ color: '#666', marginBottom: '2px' }}>
                      Especialidad
                    </div>
                    <div style={{ fontWeight: '500', marginBottom: '10px' }}>
                      {m.especialidad}
                    </div>
                    <div style={{ color: '#666', marginBottom: '4px' }}>
                      Prioridad asignada
                    </div>
                    <div
                      style={{
                        display: 'inline-block',
                        padding: '3px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: '600',
                        background: m.bg,
                        color: m.color,
                        marginBottom: '10px',
                      }}
                    >
                      {m.nivel}
                    </div>
                    <div style={{ color: '#666', fontSize: '12px' }}>
                      Tiempo estimado:{' '}
                      <strong style={{ color: '#1a1a1a' }}>{m.dias}</strong>
                    </div>
                  </div>
                </div>
              </div>
            );

          if (m.tipo === 'estado')
            return (
              <div
                key={i}
                style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: '#E1F5EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: '600',
                    color: '#0F6E56',
                    flexShrink: 0,
                  }}
                >
                  CB
                </div>
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #e2e8e5',
                    borderRadius: '16px',
                    borderBottomLeftRadius: '4px',
                    padding: '14px',
                    maxWidth: '280px',
                  }}
                >
                  {m.info ? (
                    <div style={{ fontSize: '13px' }}>
                      <p style={{ marginBottom: '10px', fontSize: '14px' }}>
                        📋 Estado de tu cita:
                      </p>
                      <div
                        style={{
                          background: '#f8faf9',
                          borderRadius: '10px',
                          padding: '12px',
                        }}
                      >
                        <div style={{ color: '#666', marginBottom: '2px' }}>
                          Radicado
                        </div>
                        <div
                          style={{
                            fontWeight: '600',
                            color: '#0F6E56',
                            fontFamily: 'monospace',
                            marginBottom: '8px',
                          }}
                        >
                          {m.radicado}
                        </div>
                        <div style={{ color: '#666', marginBottom: '2px' }}>
                          Estado
                        </div>
                        <div style={{ fontWeight: '500', marginBottom: '8px' }}>
                          {m.info.estado}
                        </div>
                        <div style={{ color: '#666', marginBottom: '2px' }}>
                          Especialidad
                        </div>
                        <div style={{ fontWeight: '500', marginBottom: '8px' }}>
                          {m.info.especialidad}
                        </div>
                        <div style={{ color: '#666', marginBottom: '2px' }}>
                          Prioridad
                        </div>
                        <div style={{ fontWeight: '500' }}>
                          {m.info.prioridad}
                        </div>
                      </div>
                      {m.info.estado !== 'Cancelada' &&
                        m.info.estado !== 'Atendida' &&
                        m.info.estado !== 'Asignada' && (
                          <button
                            onClick={() =>
                              !m.bloqueado && handleCancelar(m.radicado)
                            }
                            style={{
                              marginTop: '10px',
                              width: '100%',
                              padding: '8px',
                              borderRadius: '10px',
                              border: `1px solid ${m.bloqueado ? '#d1d9d5' : '#993C1D'}`,
                              background: '#fff',
                              color: m.bloqueado ? '#aaa' : '#993C1D',
                              fontSize: '13px',
                              cursor: m.bloqueado ? 'not-allowed' : 'pointer',
                              opacity: m.bloqueado ? 0.5 : 1,
                            }}
                          >
                            Cancelar cita
                          </button>
                        )}
                    </div>
                  ) : (
                    <p style={{ fontSize: '14px', color: '#993C1D' }}>
                      ⚠️ No encontramos ninguna cita con ese código. Verifica el
                      radicado e intenta de nuevo.
                    </p>
                  )}
                </div>
              </div>
            );

          if (m.tipo === 'despedida')
            return (
              <div
                key={i}
                style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: '#E1F5EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: '600',
                    color: '#0F6E56',
                    flexShrink: 0,
                  }}
                >
                  CB
                </div>
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #e2e8e5',
                    borderRadius: '16px',
                    borderBottomLeftRadius: '4px',
                    padding: '16px',
                    maxWidth: '280px',
                  }}
                >
                  <p
                    style={{
                      fontSize: '14px',
                      color: '#1a1a1a',
                      lineHeight: '1.6',
                      marginBottom: '14px',
                    }}
                  >
                    👋 ¡Gracias por usar el canal digital de gestión de citas de{' '}
                    <strong>SaludBot</strong>. Espero haberte sido de ayuda.
                  </p>
                  <p
                    style={{
                      fontSize: '13px',
                      color: '#666',
                      lineHeight: '1.5',
                      marginBottom: '16px',
                    }}
                  >
                    Recuerda guardar tu número de radicado para hacer
                    seguimiento a tu cita. ¡Que te mejores pronto! 🌿
                  </p>
                  <button
                    onClick={reiniciar}
                    style={{
                      width: '100%',
                      padding: '9px',
                      borderRadius: '10px',
                      border: '1px solid #0F6E56',
                      background: '#fff',
                      color: '#0F6E56',
                      fontSize: '13px',
                      cursor: 'pointer',
                      fontWeight: '500',
                    }}
                  >
                    Volver al inicio
                  </button>
                </div>
              </div>
            );

          return null;
        })}
        <div ref={bottomRef} />
      </div>

      {/* Modal cancelar */}
      {modalCancelar && (
        <div
          style={{
            position: 'absolute',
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
              maxWidth: '320px',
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
              ¿Cancelar esta cita?
            </h3>
            <p
              style={{
                fontSize: '13px',
                color: '#666',
                marginBottom: '20px',
                lineHeight: '1.5',
              }}
            >
              Esta acción no se puede deshacer. El radicado{' '}
              <span
                style={{
                  fontFamily: 'monospace',
                  color: '#0F6E56',
                  fontWeight: '600',
                }}
              >
                {modalCancelar}
              </span>{' '}
              quedará cancelado.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setModalCancelar(null)}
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
                Volver
              </button>
              <button
                onClick={confirmarCancelacion}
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
                Sí, cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid #e2e8e5',
          display: 'flex',
          gap: '8px',
          background: '#fff',
          flexShrink: 0,
          alignItems: 'center',
        }}
      >
        <label
          htmlFor={esperandoArchivo ? 'adjuntar' : undefined}
          onClick={(e) => {
            if (!esperandoArchivo) e.preventDefault();
          }}
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: '1px solid #d1d9d5',
            background: '#f8faf9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: esperandoArchivo ? 'pointer' : 'not-allowed',
            opacity: esperandoArchivo ? 1 : 0.35,
            flexShrink: 0,
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke={esperandoArchivo ? '#0F6E56' : '#999'}
            strokeWidth="2"
          >
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66L9.41 17.41a2 2 0 01-2.83-2.83l8.49-8.48" />
          </svg>
          <input
            id="adjuntar"
            type="file"
            accept=".pdf,application/pdf"
            onChange={manejarArchivo}
            style={{ display: 'none' }}
          />
        </label>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviarInput()}
          placeholder={
            esperandoArchivo
              ? 'Adjunta tu orden médica (PDF)...'
              : esperandoInput
                ? 'Escribe tu respuesta...'
                : 'Selecciona una opción arriba'
          }
          disabled={(!esperandoInput && !esperandoArchivo) || finalizado}
          style={{
            flex: 1,
            padding: '10px 16px',
            borderRadius: '24px',
            border: '1px solid #d1d9d5',
            fontSize: '14px',
            outline: 'none',
            background: esperandoInput || esperandoArchivo ? '#fff' : '#f0f0f0',
            color: '#1a1a1a',
          }}
        />
        <button
          onClick={enviarInput}
          disabled={(!esperandoInput && !esperandoArchivo) || finalizado}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: esperandoInput || esperandoArchivo ? '#0F6E56' : '#ccc',
            border: 'none',
            cursor: esperandoInput || esperandoArchivo ? 'pointer' : 'default',
            color: '#fff',
            fontSize: '16px',
            flexShrink: 0,
          }}
        >
          ➤
        </button>
      </div>
    </>
  );
}
