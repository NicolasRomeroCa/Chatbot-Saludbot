import nodemailer from 'nodemailer';

function crearTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    console.warn('⚠️ Credenciales de correo no disponibles, usando Ethereal');
    return null;
  }

  return nodemailer.createTransport({
    host: '142.250.185.108', // 🌟 IP fija de IPv4 de smtp.gmail.com (Bypassea el DNS IPv6 de Render)
    port: 465,
    secure: true,
    auth: { user, pass },
    tls: {
      rejectUnauthorized: false,
      servername: 'smtp.gmail.com' // Necesario para que el certificado SSL de Google coincida con la IP
    },
    family: 4
  });
}
export async function enviarCorreoResumen({
  nombre,
  documento,
  especialidad,
  radicado,
  prioridad,
  dias,
  correo,
}) {
  let transporter = crearTransporter();

  // Si no hay credenciales usa Ethereal como fallback
  if (!transporter) {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
      <div style="background: #0F6E56; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #fff; margin: 0;">SaludBot — Confirmación de cita</h2>
        <p style="color: #a8dfcc; margin: 4px 0 0;">Bogotá</p>
      </div>
      <div style="border: 1px solid #e2e8e5; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
        <p style="font-size: 15px;">Hola <strong>${nombre}</strong>, tu solicitud de cita ha sido registrada exitosamente.</p>
        <div style="background: #f8faf9; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
            <tr><td style="color: #666; padding: 6px 0;">Documento:</td><td style="font-weight: 600;">${documento}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Especialidad:</td><td style="font-weight: 600;">${especialidad}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Radicado:</td><td style="font-weight: 600; color: #0F6E56; font-family: monospace;">${radicado}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Prioridad:</td><td style="font-weight: 600;">${prioridad}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Tiempo estimado:</td><td style="font-weight: 600;">${dias}</td></tr>
          </table>
        </div>
        <p style="font-size: 13px; color: #666;">Guarda tu número de radicado para consultar el estado de tu cita.</p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `"SaludBot" <${process.env.EMAIL_USER || 'SaludBot@puente-aranda.co'}>`,
    to: correo,
    subject: `Confirmación de cita — Radicado ${radicado}`,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log('📧 Ethereal preview:', previewUrl);
  else console.log('📧 Correo enviado a:', correo);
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
  let transporter = crearTransporter();

  if (!transporter) {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

  const observacionHtml = observacion
    ? `
    <tr>
      <td style="color: #666; padding: 6px 0; vertical-align: top;">Observación</td>
      <td style="font-weight: 500; color: #854F0B;">${observacion}</td>
    </tr>
  `
    : '';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
      <div style="background: #0F6E56; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #fff; margin: 0;">SaludBot — Actualización de cita</h2>
        <p style="color: #a8dfcc; margin: 4px 0 0;">Bogotá</p>
      </div>
      <div style="border: 1px solid #e2e8e5; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
        <p style="font-size: 15px;">Hola <strong>${nombre}</strong>, el estado de tu solicitud ha sido actualizado.</p>
        <div style="background: #f8faf9; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
            <tr><td style="color: #666; padding: 6px 0;">Especialidad:</td><td style="font-weight: 600;">${especialidad}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Radicado:</td><td style="font-weight: 600; color: #0F6E56; font-family: monospace;">${radicado}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Estado anterior:</td><td style="font-weight: 600;">${estadoAnterior}</td></tr>
            <tr><td style="color: #666; padding: 6px 0;">Estado actual:</td><td style="font-weight: 600; color: #0F6E56;">${estadoNuevo}</td></tr>
            ${observacionHtml}
          </table>
        </div>
        <p style="font-size: 13px; color: #666;">Puedes consultar el estado de tu cita en cualquier momento usando tu número de radicado.</p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `"SaludBot" <${process.env.EMAIL_USER || 'saludbot@sivfi.co'}>`,
    to: correo,
    subject: `Actualización de tu cita — ${radicado}`,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log('📧 Ethereal preview:', previewUrl);
  else console.log('📧 Notificación enviada a:', correo);
}
