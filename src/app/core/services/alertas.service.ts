import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SupabaseService } from './supabase.service';
import { EmailService } from './email.service';
import { NotificacionesService } from './notificaciones.service';
import {
  Alerta,
  AlertaConRelaciones,
  TipoAlerta,
  DatosEmailAlerta
} from '../models/alerta.model';

@Injectable({
  providedIn: 'root'
})
export class AlertasService {
  private alertasSubject = new BehaviorSubject<AlertaConRelaciones[]>([]);
  public alertas$ = this.alertasSubject.asObservable();

  constructor(
    private supabase: SupabaseService,
    private emailService: EmailService,
    private notificacionesService: NotificacionesService
  ) {}

  // Crear alerta urgente desde paciente
  async crearAlertaUrgente(
    pacienteId: string,
    doctorId: string,
    mensaje: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Crear registro de alerta en BD
      const { data: alerta, error: alertaError } = await this.supabase.from('alertas')
        .insert({
          paciente_id: pacienteId,
          doctor_id: doctorId,
          tipo: 'urgente',
          mensaje,
          estado: 'pendiente',
          email_enviado: false
        })
        .select(`
          *,
          paciente:pacientes!inner(
            id,
            profiles!inner(nombre, apellido, telefono, email)
          ),
          doctor:doctors!inner(
            id,
            profiles!inner(nombre, apellido, email, especialidad)
          )
        `)
        .single();

      if (alertaError) throw alertaError;

      // 2. Crear notificación en tiempo real para el doctor
      await this.notificacionesService.crear({
        tipo: 'alerta_urgente',
        remitente_id: pacienteId,
        destinatario_id: doctorId,
        titulo: 'Alerta Urgente de Paciente',
        mensaje: mensaje,
        area: 'general',
        prioridad: 'alta',
        alerta_id: alerta.id
      });

      // 3. Enviar email al doctor (mediante Edge Function)
      const datosEmail: DatosEmailAlerta = {
        doctor_email: alerta.doctor.profiles.email,
        doctor_nombre: `${alerta.doctor.profiles.nombre} ${alerta.doctor.profiles.apellido}`,
        paciente_nombre: `${alerta.paciente.profiles.nombre} ${alerta.paciente.profiles.apellido}`,
        paciente_telefono: alerta.paciente.profiles.telefono,
        tipo_alerta: 'urgente',
        mensaje: mensaje,
        fecha: new Date(),
        link_expediente: `${window.location.origin}/doctor/expediente/${pacienteId}`
      };

      const emailResult = await this.emailService.enviarEmailAlerta(datosEmail);

      // Actualizar estado del email
      await this.supabase.from('alertas')
        .update({
          email_enviado: emailResult.success,
          email_error: emailResult.error
        })
        .eq('id', alerta.id);

      return { success: true };
    } catch (error: any) {
      console.error('Error creando alerta:', error);
      return { success: false, error: error.message };
    }
  }

  // Obtener alertas del doctor
  async getAlertasByDoctor(doctorId: string): Promise<AlertaConRelaciones[]> {
    const { data, error } = await this.supabase.from('alertas')
      .select(`
        *,
        paciente:pacientes!inner(
          id,
          profiles!inner(nombre, apellido, telefono, email, avatar_url)
        ),
        doctor:doctors!inner(
          id,
          profiles!inner(nombre, apellido, email)
        )
      `)
      .eq('doctor_id', doctorId)
      .order('fecha_creacion', { ascending: false });

    if (error) throw error;

    const alertas = data.map(a => ({
      ...a,
      fecha_creacion: new Date(a.fecha_creacion),
      fecha_atencion: a.fecha_atencion ? new Date(a.fecha_atencion) : undefined
    }));

    this.alertasSubject.next(alertas);
    return alertas;
  }

  // Obtener alertas pendientes
  async getAlertasPendientes(doctorId: string): Promise<AlertaConRelaciones[]> {
    const { data, error } = await this.supabase.from('alertas')
      .select(`
        *,
        paciente:pacientes!inner(
          id,
          profiles!inner(nombre, apellido, telefono, email, avatar_url)
        )
      `)
      .eq('doctor_id', doctorId)
      .eq('estado', 'pendiente')
      .order('fecha_creacion', { ascending: false });

    if (error) throw error;

    return data.map(a => ({
      ...a,
      fecha_creacion: new Date(a.fecha_creacion)
    }));
  }

  // Marcar alerta como atendida
  async marcarComoAtendida(alertaId: string, notasDoctor?: string) {
    const { error } = await this.supabase.from('alertas')
      .update({
        estado: 'atendida',
        fecha_atencion: new Date(),
        notas_doctor: notasDoctor
      })
      .eq('id', alertaId);

    if (error) throw error;
  }

  // Cerrar alerta
  async cerrarAlerta(alertaId: string, notasDoctor?: string) {
    const { error } = await this.supabase.from('alertas')
      .update({
        estado: 'cerrada',
        notas_doctor: notasDoctor
      })
      .eq('id', alertaId);

    if (error) throw error;
  }

  // Inicializar listener en tiempo real
  initRealtimeListener(doctorId: string) {
    this.supabase.subscribeToTable('alertas', 'INSERT', async (payload) => {
      if (payload.new.doctor_id === doctorId) {
        await this.getAlertasByDoctor(doctorId);
      }
    });
  }
}
