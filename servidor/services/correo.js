export async function enviarCorreoResumen({
  nombre,
  documento,
  especialidad,
  radicado,
  prioridad,
  dias,
  correo,
}) {
  try {
    const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY, // Asegúrate de agregar esta variable en Vercel/Render
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'SaludBot',
          email: 'nicolucasromero@gmail.com', // Reemplaza con el correo que registraste y validaste en Brevo
        },
        to: [{ email: correo }],
        subject: `Confirmación de cita — Radicado ${radicado}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <div style="background: #0F6E56; padding: 20px; border-radius: 8px 8px 0 0;">
              <h2 style="color: #fff; margin: 0;">SaludBot — Confirmación de cita</h2>
              <p style="color: #a8dfcc; margin: 4px 0 0;">Bogotá</p>
            </div>
            <div style="border: 1px solid #e2e8e5; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
              <p style="font-size: 15px;">Hola <strong>${nombre}</strong>, tu solicitud de cita ha sido registrada exitosamente.</p>
              <div style="background: #f8faf9; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
                  <tr><td style="color: #666; padding: 6px 0;">Documento</td><td style="font-weight: 600;">${documento}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Especialidad</td><td style="font-weight: 600;">${especialidad}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Radicado</td><td style="font-weight: 600; color: #0F6E56; font-family: monospace;">${radicado}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Prioridad</td><td style="font-weight: 600;">${prioridad}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Tiempo estimado</td><td style="font-weight: 600;">${dias}</td></tr>
                </table>
              </div>
              <p style="font-size: 13px; color: #666;">Guarda tu número de radicado para consultar el estado de tu cita.</p>
            </div>
          </div>
        `,
      }),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json();
      throw new Error(errorData.message || 'Error al enviar correo con Brevo');
    }

    console.log('📧 Correo de confirmación enviado a:', correo);
  } catch (err) {
    console.error('Error enviando correo:', err.message);
  }
}

export async function enviarCorreoActualizacion({
  nombre,
  especialidad,
  radicado,
  estadoAnterior,
  estadoNuevo,
  correo,
  observacion,
}) {
  const observacionHtml = observacion
    ? `
    <tr><td style="color: #666; padding: 6px 0; vertical-align: top;">Observación</td>
    <td style="font-weight: 500; color: #854F0B;">${observacion}</td></tr>
  `
    : '';

  try {
    const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'SaludBot',
          email: 'nicolucasromero@gmail.com', // Reemplaza con el correo que registraste y validaste en Brevo
        },
        to: [{ email: correo }],
        subject: `Actualización de tu cita — ${radicado}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <div style="background: #0F6E56; padding: 20px; border-radius: 8px 8px 0 0;">
              <h2 style="color: #fff; margin: 0;">SaludBot — Actualización de cita</h2>
              <p style="color: #a8dfcc; margin: 4px 0 0;">Bogotá</p>
            </div>
            <div style="border: 1px solid #e2e8e5; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
              <p style="font-size: 15px;">Hola <strong>${nombre}</strong>, el estado de tu solicitud ha sido actualizado.</p>
              <div style="background: #f8faf9; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
                  <tr><td style="color: #666; padding: 6px 0;">Especialidad</td><td style="font-weight: 600;">${especialidad}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Radicado</td><td style="font-weight: 600; color: #0F6E56; font-family: monospace;">${radicado}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Estado anterior</td><td style="font-weight: 600;">${estadoAnterior}</td></tr>
                  <tr><td style="color: #666; padding: 6px 0;">Estado actual</td><td style="font-weight: 600; color: #0F6E56;">${estadoNuevo}</td></tr>
                  ${observacionHtml}
                </table>
              </div>
              <p style="font-size: 13px; color: #666;">Puedes consultar el estado de tu cita usando tu número de radicado.</p>
            </div>
          </div>
        `,
      }),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json();
      throw new Error(
        errorData.message || 'Error al enviar notificación con Brevo'
      );
    }

    console.log('📧 Notificación de actualización enviada a:', correo);
  } catch (err) {
    console.error('Error enviando notificación:', err.message);
  }
}
