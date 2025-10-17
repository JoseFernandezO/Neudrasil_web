import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SupabaseService } from './supabase.service';
import {
  Notificacion,
  NotificacionConRemitente,
  TipoNotificacion
} from '../models/notificacion.model';

@Injectable({
  providedIn: 'root'
})
export class NotificacionesService {
  private notificacionesSubject = new BehaviorSubject<NotificacionConRemitente[]>([]);
  public notificaciones$ = this.notificacionesSubject.asObservable();

  private noLeidasCountSubject = new BehaviorSubject<number>(0);
  public noLeidasCount$ = this.noLeidasCountSubject.asObservable();

  constructor(private supabase: SupabaseService) {}

  // Inicializar listener en tiempo real
  initRealtimeListener(usuarioId: string) {
    this.supabase.subscribeToTable('notificaciones', '*', (payload) => {
      if (payload.new?.destinatario_id === usuarioId) {
        this.loadNotificaciones(usuarioId);
      }
    });
  }

  // Cargar notificaciones del usuario
  async loadNotificaciones(usuarioId: string) {
    const { data, error } = await this.supabase.from('notificaciones')
      .select(`
        *,
        remitente:profiles!notificaciones_remitente_id_fkey(*)
      `)
      .eq('destinatario_id', usuarioId)
      .order('fecha_creacion', { ascending: false });

    if (error) {
      console.error('Error cargando notificaciones:', error);
      return;
    }

    const notificaciones = data.map(n => ({
      ...n,
      fecha_creacion: new Date(n.fecha_creacion)
    }));

    this.notificacionesSubject.next(notificaciones);
    this.updateNoLeidasCount(notificaciones);
  }

  // Crear notificación
  async crear(notificacion: Omit<Notificacion, 'id' | 'fecha_creacion' | 'leida'>) {
    const { data, error } = await this.supabase.from('notificaciones')
      .insert({ ...notificacion, leida: false })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Marcar como leída
  async marcarComoLeida(id: string) {
    const { error } = await this.supabase.from('notificaciones')
      .update({ leida: true })
      .eq('id', id);

    if (error) throw error;
  }

  // Marcar todas como leídas
  async marcarTodasComoLeidas(usuarioId: string) {
    const { error } = await this.supabase.from('notificaciones')
      .update({ leida: true })
      .eq('destinatario_id', usuarioId)
      .eq('leida', false);

    if (error) throw error;
    await this.loadNotificaciones(usuarioId);
  }

  // Eliminar notificación
  async eliminar(id: string) {
    const { error } = await this.supabase.from('notificaciones')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // Actualizar contador de no leídas
  private updateNoLeidasCount(notificaciones: Notificacion[]) {
    const count = notificaciones.filter(n => !n.leida).length;
    this.noLeidasCountSubject.next(count);
  }

  // Obtener contador actual
  getNoLeidasCount(): number {
    return this.noLeidasCountSubject.value;
  }
}
