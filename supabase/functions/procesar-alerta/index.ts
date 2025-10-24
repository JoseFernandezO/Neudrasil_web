// supabase/functions/procesar-alerta/index.ts
// Esta función se ejecuta automáticamente cuando se inserta una nueva alerta
// mediante un Database Webhook o llamada directa

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const resendApiKey = Deno.env.get('RESEND_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);
const resend = new Resend(resendApiKey);

interface AlertaPayload {
  type: 'INSERT';
  table: 'alertas';
  record: {
    id: string;
    paciente_id: string;
    doctor_id: string;
    tipo: string;
    mensaje: string;
    fecha_creacion: string;
  };
}

serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  let alertaId: string | null = null;

  try {
    const payload: AlertaPayload = await req.json();

    // Validaciones...
    if (payload.type !== 'INSERT' || payload.table !== 'alertas') {
      return new Response(
        JSON.stringify({ error: 'Evento no válido' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    alertaId = payload.record.id;
    const alerta = payload.record;

    // Obtener información completa del paciente
    const { data: pacienteData, error: pacienteError } = await supabase
      .from('pacientes')
      .select(`
        id,
        profiles!inner(nombre, apellido, telefono, email)
      `)
      .eq('id', alerta.paciente_id)
      .single();

    if (pacienteError || !pacienteData) {
      throw new Error('No se pudo obtener información del paciente');
    }

    // Obtener información del doctor
    const { data: doctorData, error: doctorError } = await supabase
      .from('doctors')
      .select(`
        id,
        especialidad,
        profiles!inner(nombre, apellido, email)
      `)
      .eq('id', alerta.doctor_id)
      .single();

    if (doctorError || !doctorData) {
      throw new Error('No se pudo obtener información del doctor');
    }

    // Obtener la última sesión del paciente para contexto
    const { data: ultimaSesion } = await supabase
      .from('sesiones')
      .select('diagnostico')
      .eq('paciente_id', alerta.paciente_id)
      .eq('doctor_id', alerta.doctor_id)
      .order('fecha', { ascending: false })
      .limit(1)
      .single();

    // Preparar datos para el email
    const emailData = {
      doctor_email: doctorData.profiles.email,
      doctor_nombre: `${doctorData.profiles.nombre} ${doctorData.profiles.apellido}`,
      paciente_nombre: `${pacienteData.profiles.nombre} ${pacienteData.profiles.apellido}`,
      paciente_telefono: pacienteData.profiles.telefono,
      tipo_alerta: alerta.tipo,
      mensaje: alerta.mensaje,
      fecha: alerta.fecha_creacion,
      ultimo_diagnostico: ultimaSesion?.diagnostico,
      link_expediente: `${Deno.env.get('APP_URL')}/doctor/expediente/${alerta.paciente_id}`
    };

    // Enviar email
    const emailResult = await enviarEmailAlerta(emailData);

    // Actualizar la alerta con el estado del email
    await supabase
      .from('alertas')
      .update({
        email_enviado: true
      })
      .eq('id', alerta.id);

    // Crear notificación en tiempo real para el doctor
    await supabase
      .from('notificaciones')
      .insert({
        tipo: 'alerta_urgente',
        remitente_id: alerta.paciente_id,
        destinatario_id: alerta.doctor_id,
        titulo: '🚨 Alerta Urgente de Paciente',
        mensaje: `${pacienteData.profiles.nombre} ${pacienteData.profiles.apellido} ha enviado una alerta urgente: "${alerta.mensaje}"`,
        area: 'general',
        prioridad: 'alta',
        alerta_id: alerta.id
      });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Alerta procesada y email enviado',
        email_id: emailResult.id
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error procesando alerta:', error);

    // Intentar actualizar la alerta con el error
    try {
      const payload: AlertaPayload = await req.json();
      await supabase
        .from('alertas')
        .update({
          email_enviado: false,
          email_error: error.message
        })
        .eq('id', payload.record.id);
    } catch (updateError) {
      console.error('Error actualizando estado de alerta:', updateError);
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});

// Función para enviar el email de alerta
async function enviarEmailAlerta(data: any) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
        .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; }
        .alert-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 20px 0; border-radius: 4px; }
        .info-row { margin: 15px 0; padding: 10px; background: white; border-radius: 4px; }
        .label { font-weight: bold; color: #555; }
        .message-box { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 2px solid #ef4444; }
        .button { display: inline-block; background: #4dffa6; color: #1e293b; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; padding: 20px; color: #777; font-size: 12px; border-top: 1px solid #ddd; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🚨 Alerta Urgente de Paciente</h1>
      </div>
      <div class="content">
        <p>Hola Dr. ${data.doctor_nombre},</p>

        <div class="alert-box">
          <p style="margin: 0; font-size: 16px;"><strong>Tu paciente ${data.paciente_nombre} requiere atención urgente.</strong></p>
        </div>

        <div class="info-row">
          <span class="label">👤 Paciente:</span> ${data.paciente_nombre}
        </div>
        <div class="info-row">
          <span class="label">📞 Teléfono:</span> ${data.paciente_telefono}
        </div>
        <div class="info-row">
          <span class="label">📅 Fecha y hora:</span> ${new Date(data.fecha).toLocaleString('es-ES', {
    dateStyle: 'full',
    timeStyle: 'short'
  })}
        </div>
        <div class="info-row">
          <span class="label">⚠️ Tipo de alerta:</span> <strong style="color: #dc2626; text-transform: uppercase;">${data.tipo_alerta}</strong>
        </div>

        <div class="message-box">
          <p class="label" style="margin-top: 0;">Mensaje del paciente:</p>
          <p style="font-size: 16px; font-style: italic; color: #374151; margin-bottom: 0;">"${data.mensaje}"</p>
        </div>

        ${data.ultimo_diagnostico ? `
        <div class="info-row">
          <span class="label">📋 Último diagnóstico:</span> ${data.ultimo_diagnostico}
        </div>
        ` : ''}

        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.link_expediente}" class="button">📁 Ver Expediente Completo del Paciente</a>
        </div>

        <div style="background: #fef2f2; padding: 15px; border-radius: 8px; border-left: 4px solid #ef4444; margin-top: 20px;">
          <p style="margin: 0; color: #991b1b;">
            <strong>⏰ Acción requerida:</strong> Por favor, contacta a tu paciente lo antes posible para atender su situación.
          </p>
        </div>
      </div>
      <div class="footer">
        <p style="margin: 5px 0;"><strong>Neudrassil</strong></p>
        <p style="margin: 5px 0;">Sistema de Gestión de Neurorehabilitación</p>
        <p style="margin: 5px 0;">Este es un email automático, por favor no responder.</p>
      </div>
    </body>
    </html>
  `;

  return await resend.emails.send({
    from: 'Neudrassil Alertas <alertas@neudrassil.com>',
    to: data.doctor_email,
    subject: `🚨 URGENTE: Alerta de ${data.paciente_nombre}`,
    html: htmlContent,
    // Configurar prioridad alta
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high'
    }
  });
}
