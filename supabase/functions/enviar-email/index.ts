// supabase/functions/enviar-email/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

interface EmailAlertaData {
  tipo: string;
  doctor_email: string;
  doctor_nombre: string;
  paciente_nombre: string;
  paciente_telefono: string;
  tipo_alerta: string;
  mensaje: string;
  fecha: string;
  ultimo_diagnostico?: string;
  link_expediente: string;
}

interface EmailRecordatorioData {
  tipo: string;
  destinatario: string;
  nombrePaciente: string;
  fechaSesion: string;
  hora: string;
}

interface EmailCanceladaData {
  tipo: string;
  destinatario: string;
  nombreRemitente: string;
  fechaSesion: string;
  motivo: string;
}

serve(async (req) => {
  // Configurar CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const body = await req.json();
    const { tipo } = body;

    let emailResult;

    switch (tipo) {
      case 'alerta_urgente':
        emailResult = await enviarAlertaUrgente(body as EmailAlertaData);
        break;
      case 'recordatorio_sesion':
        emailResult = await enviarRecordatorioSesion(body as EmailRecordatorioData);
        break;
      case 'cita_cancelada':
        emailResult = await enviarCitaCancelada(body as EmailCanceladaData);
        break;
      default:
        throw new Error('Tipo de email no soportado');
    }

    return new Response(
      JSON.stringify({ success: true, data: emailResult }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
});

// ========================================
// TEMPLATES DE EMAILS
// ========================================

async function enviarAlertaUrgente(data: EmailAlertaData) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .alert-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 20px 0; border-radius: 4px; }
        .info-row { margin: 10px 0; }
        .label { font-weight: bold; color: #555; }
        .button { display: inline-block; background: #4dffa6; color: #1e293b; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 20px; }
        .footer { text-align: center; margin-top: 30px; color: #777; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🚨 Alerta Urgente de Paciente</h1>
        </div>
        <div class="content">
          <p>Hola Dr. ${data.doctor_nombre},</p>

          <div class="alert-box">
            <p><strong>Tu paciente ${data.paciente_nombre} ha enviado una alerta urgente.</strong></p>
          </div>

          <div class="info-row">
            <span class="label">Paciente:</span> ${data.paciente_nombre}
          </div>
          <div class="info-row">
            <span class="label">Teléfono:</span> ${data.paciente_telefono}
          </div>
          <div class="info-row">
            <span class="label">Fecha de la alerta:</span> ${new Date(data.fecha).toLocaleString('es-ES')}
          </div>
          <div class="info-row">
            <span class="label">Tipo:</span> ${data.tipo_alerta.toUpperCase()}
          </div>

          <div style="background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 1px solid #ddd;">
            <p class="label">Mensaje del paciente:</p>
            <p style="font-style: italic;">"${data.mensaje}"</p>
          </div>

          ${data.ultimo_diagnostico ? `
          <div class="info-row">
            <span class="label">Último diagnóstico:</span> ${data.ultimo_diagnostico}
          </div>
          ` : ''}

          <div style="text-align: center;">
            <a href="${data.link_expediente}" class="button">Ver Expediente Completo</a>
          </div>

          <p style="margin-top: 30px; font-size: 14px; color: #666;">
            Por favor, contacta a tu paciente lo antes posible para atender su situación.
          </p>
        </div>
        <div class="footer">
          <p>Este es un email automático de Neudrassil</p>
          <p>Sistema de Gestión de Neurorehabilitación</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await resend.emails.send({
    from: 'Neudrassil <alertas@neudrassil.com>',
    to: data.doctor_email,
    subject: `🚨 Alerta Urgente: ${data.paciente_nombre}`,
    html: htmlContent,
  });
}

async function enviarRecordatorioSesion(data: EmailRecordatorioData) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4dffa6, #ccffff); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .info-box { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 2px solid #4dffa6; }
        .footer { text-align: center; margin-top: 30px; color: #777; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📅 Recordatorio de Sesión</h1>
        </div>
        <div class="content">
          <p>Hola,</p>

          <div class="info-box">
            <p>Este es un recordatorio de tu próxima sesión:</p>
            <p><strong>Paciente:</strong> ${data.nombrePaciente}</p>
            <p><strong>Fecha:</strong> ${new Date(data.fechaSesion).toLocaleDateString('es-ES')}</p>
            <p><strong>Hora:</strong> ${data.hora}</p>
          </div>

          <p>No olvides revisar las notas previas antes de la sesión.</p>
        </div>
        <div class="footer">
          <p>Neudrassil - Sistema de Gestión de Neurorehabilitación</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await resend.emails.send({
    from: 'Neudrassil <recordatorios@neudrassil.com>',
    to: data.destinatario,
    subject: `Recordatorio: Sesión con ${data.nombrePaciente}`,
    html: htmlContent,
  });
}

async function enviarCitaCancelada(data: EmailCanceladaData) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #fef2f2; color: #dc2626; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .footer { text-align: center; margin-top: 30px; color: #777; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>❌ Cita Cancelada</h1>
        </div>
        <div class="content">
          <p>Hola,</p>
          <p><strong>${data.nombreRemitente}</strong> ha cancelado la cita programada para el <strong>${new Date(data.fechaSesion).toLocaleDateString('es-ES')}</strong>.</p>
          <p><strong>Motivo:</strong> ${data.motivo}</p>
          <p>Por favor, coordina una nueva fecha si es necesario.</p>
        </div>
        <div class="footer">
          <p>Neudrassil - Sistema de Gestión de Neurorehabilitación</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await resend.emails.send({
    from: 'Neudrassil <notificaciones@neudrassil.com>',
    to: data.destinatario,
    subject: 'Cita Cancelada',
    html: htmlContent,
  });
}
