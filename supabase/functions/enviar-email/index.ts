  // supabase/functions/procesar-alerta/index.ts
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

    let alertaId: string | null = null;

    try {
      const payload: AlertaPayload = await req.json();

      // Validar que es un INSERT en la tabla alertas
      if (payload.type !== 'INSERT' || payload.table !== 'alertas') {
        return new Response(
          JSON.stringify({ error: 'Evento no válido' }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            }
          }
        );
      }

      alertaId = payload.record.id;
      const alerta = payload.record;

      console.log('Procesando alerta:', alertaId);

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
        console.error('Error obteniendo paciente:', pacienteError);
        throw new Error('No se pudo obtener información del paciente');
      }

      console.log('Paciente encontrado:', pacienteData.profiles.nombre);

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
        console.error('Error obteniendo doctor:', doctorError);
        throw new Error('No se pudo obtener información del doctor');
      }

      console.log('Doctor encontrado:', doctorData.profiles.nombre);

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

      console.log('Enviando email a:', emailData.doctor_email);

      // Enviar email
      const emailResult = await enviarEmailAlerta(emailData);

      console.log('Email enviado exitosamente:', emailResult.id);

      // Actualizar la alerta con el estado del email
      const { error: updateError } = await supabase
        .from('alertas')
        .update({
          email_enviado: true
        })
        .eq('id', alerta.id);

      if (updateError) {
        console.error('Error actualizando alerta:', updateError);
      }

      // Crear notificación en tiempo real para el doctor
      const { error: notifError } = await supabase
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

      if (notifError) {
        console.error('Error creando notificación:', notifError);
      }

      console.log('Alerta procesada completamente');

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Alerta procesada y email enviado',
          email_id: emailResult.id
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          status: 200
        }
      );

    } catch (error) {
      console.error('Error procesando alerta:', error);

      // Intentar actualizar la alerta con el error
      if (alertaId) {
        try {
          const { error: updateError } = await supabase
            .from('alertas')
            .update({
              email_enviado: false,
              email_error: error.message
            })
            .eq('id', alertaId);

          if (updateError) {
            console.error('Error actualizando estado de alerta:', updateError);
          }
        } catch (updateError) {
          console.error('Error crítico actualizando alerta:', updateError);
        }
      }

      return new Response(
        JSON.stringify({
          success: false,
          error: error.message
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          status: 500
        }
      );
    }
  });

  // ========================================
  // FUNCIÓN PARA ENVIAR EMAIL DE ALERTA
  // ========================================
  async function enviarEmailAlerta(data: any) {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .header {
            background: linear-gradient(135deg, #ef4444, #dc2626);
            color: white;
            padding: 40px 30px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 600;
          }
          .content {
            padding: 40px 30px;
          }
          .alert-box {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 20px;
            margin: 25px 0;
            border-radius: 4px;
          }
          .alert-box p {
            margin: 0;
            font-size: 16px;
            color: #856404;
          }
          .info-section {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 25px 0;
          }
          .info-row {
            padding: 12px 0;
            border-bottom: 1px solid #e9ecef;
          }
          .info-row:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: 600;
            color: #495057;
            display: inline-block;
            min-width: 120px;
          }
          .value {
            color: #212529;
          }
          .message-box {
            background: white;
            padding: 25px;
            margin: 25px 0;
            border-radius: 8px;
            border: 2px solid #ef4444;
            box-shadow: 0 2px 4px rgba(239, 68, 68, 0.1);
          }
          .message-box .label {
            display: block;
            margin-bottom: 10px;
            color: #dc2626;
          }
          .message-text {
            font-size: 16px;
            font-style: italic;
            color: #374151;
            line-height: 1.8;
          }
          .button {
            display: inline-block;
            background: #4dffa6;
            color: #1e293b;
            padding: 16px 32px;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            font-size: 16px;
            text-align: center;
            transition: all 0.3s ease;
          }
          .button:hover {
            background: #3de896;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(77, 255, 166, 0.3);
          }
          .action-section {
            text-align: center;
            margin: 30px 0;
          }
          .warning-box {
            background: #fef2f2;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #ef4444;
            margin-top: 25px;
          }
          .warning-box p {
            margin: 0;
            color: #991b1b;
            font-size: 15px;
          }
          .footer {
            text-align: center;
            padding: 30px;
            background: #f8f9fa;
            color: #6c757d;
            font-size: 14px;
          }
          .footer p {
            margin: 5px 0;
          }
          .footer strong {
            color: #495057;
          }
          @media only screen and (max-width: 600px) {
            .container {
              margin: 10px;
            }
            .header, .content {
              padding: 20px;
            }
            .header h1 {
              font-size: 24px;
            }
            .label {
              display: block;
              margin-bottom: 5px;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 Alerta Urgente de Paciente</h1>
          </div>

          <div class="content">
            <p style="font-size: 16px; margin-bottom: 20px;">Hola <strong>Dr. ${data.doctor_nombre}</strong>,</p>

            <div class="alert-box">
              <p><strong>Tu paciente ${data.paciente_nombre} requiere atención urgente.</strong></p>
            </div>

            <div class="info-section">
              <div class="info-row">
                <span class="label">👤 Paciente:</span>
                <span class="value">${data.paciente_nombre}</span>
              </div>
              <div class="info-row">
                <span class="label">📞 Teléfono:</span>
                <span class="value">${data.paciente_telefono}</span>
              </div>
              <div class="info-row">
                <span class="label">📅 Fecha y hora:</span>
                <span class="value">${new Date(data.fecha).toLocaleString('es-ES', {
      dateStyle: 'full',
      timeStyle: 'short'
    })}</span>
              </div>
              <div class="info-row">
                <span class="label">⚠️ Tipo de alerta:</span>
                <span class="value" style="color: #dc2626; font-weight: 600; text-transform: uppercase;">${data.tipo_alerta}</span>
              </div>
            </div>

            <div class="message-box">
              <span class="label">💬 Mensaje del paciente:</span>
              <p class="message-text">"${data.mensaje}"</p>
            </div>

            ${data.ultimo_diagnostico ? `
            <div class="info-section">
              <div class="info-row">
                <span class="label">📋 Último diagnóstico:</span>
                <span class="value">${data.ultimo_diagnostico}</span>
              </div>
            </div>
            ` : ''}

            <div class="action-section">
              <a href="${data.link_expediente}" class="button">
                📁 Ver Expediente Completo del Paciente
              </a>
            </div>

            <div class="warning-box">
              <p>
                <strong>⏰ Acción requerida:</strong> Por favor, contacta a tu paciente lo antes posible para atender su situación.
              </p>
            </div>
          </div>

          <div class="footer">
            <p><strong>Neudrassil</strong></p>
            <p>Sistema de Gestión de Neurorehabilitación</p>
            <p style="margin-top: 10px; color: #868e96;">Este es un email automático, por favor no responder.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Texto plano como fallback
    const textContent = `
  ALERTA URGENTE DE PACIENTE

  Hola Dr. ${data.doctor_nombre},

  Tu paciente ${data.paciente_nombre} ha enviado una alerta urgente.

  INFORMACIÓN DEL PACIENTE:
  - Paciente: ${data.paciente_nombre}
  - Teléfono: ${data.paciente_telefono}
  - Fecha y hora: ${new Date(data.fecha).toLocaleString('es-ES')}
  - Tipo de alerta: ${data.tipo_alerta.toUpperCase()}

  MENSAJE DEL PACIENTE:
  "${data.mensaje}"

  ${data.ultimo_diagnostico ? `Último diagnóstico: ${data.ultimo_diagnostico}` : ''}

  Ver expediente completo: ${data.link_expediente}

  Por favor, contacta a tu paciente lo antes posible.

  ---
  Neudrassil - Sistema de Gestión de Neurorehabilitación
  Este es un email automático, por favor no responder.
    `;

    try {
      const result = await resend.emails.send({
        from: 'Neudrassil Alertas <alertas@neudrassil.com>',
        to: data.doctor_email,
        subject: `🚨 URGENTE: Alerta de ${data.paciente_nombre}`,
        html: htmlContent,
        text: textContent,
        // Configurar prioridad alta
        headers: {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'high'
        }
      });

      return result;
    } catch (error) {
      console.error('Error enviando email con Resend:', error);
      throw new Error(`Error al enviar email: ${error.message}`);
    }
  }
