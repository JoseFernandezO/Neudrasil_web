import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { DatosEmailAlerta } from '../models/alerta.model';

@Injectable({
  providedIn: 'root'
})
export class EmailService {

  constructor(private supabase: SupabaseService) {}

  // Enviar email de alerta urgente (via Edge Function)
  async enviarEmailAlerta(datos: DatosEmailAlerta): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await this.supabase.client.functions.invoke('enviar-email', {
        body: {
          tipo: 'alerta_urgente',
          ...datos
        }
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('Error enviando email de alerta:', error);
      return { success: false, error: error.message };
    }
  }

  // Enviar recordatorio de sesión
  async enviarRecordatorioSesion(
    destinatario: string,
    nombrePaciente: string,
    fechaSesion: Date,
    hora: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await this.supabase.client.functions.invoke('enviar-email', {
        body: {
          tipo: 'recordatorio_sesion',
          destinatario,
          nombrePaciente,
          fechaSesion: fechaSesion.toISOString(),
          hora
        }
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('Error enviando recordatorio:', error);
      return { success: false, error: error.message };
    }
  }

  // Enviar notificación de cita cancelada
  async enviarCitaCancelada(
    destinatario: string,
    nombreRemitente: string,
    fechaSesion: Date,
    motivo: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await this.supabase.client.functions.invoke('enviar-email', {
        body: {
          tipo: 'cita_cancelada',
          destinatario,
          nombreRemitente,
          fechaSesion: fechaSesion.toISOString(),
          motivo
        }
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('Error enviando notificación de cancelación:', error);
      return { success: false, error: error.message };
    }
  }
}
