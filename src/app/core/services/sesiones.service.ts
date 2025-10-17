import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import {
  Sesion,
  SesionConRelaciones,
  NotaProgreso,
  TipoSesion,
  EstadoSesion
} from '../models/sesion.model';

@Injectable({
  providedIn: 'root'
})
export class SesionesService {

  constructor(
    private supabase: SupabaseService,
    private auth: AuthService
  ) {}

  // Obtener sesiones del doctor
  async getSesionesByDoctor(doctorId: string): Promise<SesionConRelaciones[]> {
    const { data, error } = await this.supabase.from('sesiones')
      .select(`
        *,
        paciente:pacientes!inner(
          id,
          profiles!inner(nombre, apellido, telefono, email, avatar_url)
        )
      `)
      .eq('doctor_id', doctorId)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return this.transformSesiones(data);
  }

  // Obtener sesiones del paciente
  async getSesionesByPaciente(pacienteId: string): Promise<SesionConRelaciones[]> {
    const { data, error } = await this.supabase.from('sesiones')
      .select(`
        *,
        doctor:doctors!inner(
          id,
          profiles!inner(nombre, apellido, telefono, email, avatar_url, especialidad)
        )
      `)
      .eq('paciente_id', pacienteId)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return this.transformSesiones(data);
  }

  // Crear nueva sesión
  async crearSesion(sesion: Omit<Sesion, 'id' | 'fecha_creacion' | 'fecha_actualizacion'>) {
    const { data, error } = await this.supabase.from('sesiones')
      .insert(sesion)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Actualizar sesión
  async actualizarSesion(id: string, updates: Partial<Sesion>) {
    const { data, error } = await this.supabase.from('sesiones')
      .update({ ...updates, fecha_actualizacion: new Date() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Cancelar sesión
  async cancelarSesion(id: string, motivo: string) {
    return this.actualizarSesion(id, {
      estado: 'cancelada',
      motivo_cancelacion: motivo
    });
  }

  // Completar sesión
  async completarSesion(id: string, notas?: string) {
    return this.actualizarSesion(id, {
      estado: 'completada',
      ...(notas && { notas })
    });
  }

  // Obtener sesión por ID
  async getSesionById(id: string): Promise<SesionConRelaciones> {
    const { data, error } = await this.supabase.from('sesiones')
      .select(`
        *,
        paciente:pacientes!inner(
          id,
          profiles!inner(*)
        ),
        doctor:doctors!inner(
          id,
          profiles!inner(*)
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return this.transformSesion(data);
  }

  // Obtener sesiones próximas
  async getSesionesProximas(usuarioId: string, tipo: 'doctor' | 'paciente', limite = 5) {
    const column = tipo === 'doctor' ? 'doctor_id' : 'paciente_id';
    const now = new Date().toISOString();

    const { data, error } = await this.supabase.from('sesiones')
      .select(`
        *,
        paciente:pacientes!inner(profiles!inner(*)),
        doctor:doctors!inner(profiles!inner(*))
      `)
      .eq(column, usuarioId)
      .eq('estado', 'programada')
      .gte('fecha', now)
      .order('fecha', { ascending: true })
      .limit(limite);

    if (error) throw error;
    return this.transformSesiones(data);
  }

  // === NOTAS DE PROGRESO ===

  // Agregar nota de progreso
  async agregarNotaProgreso(nota: Omit<NotaProgreso, 'id' | 'fecha'>) {
    const { data, error } = await this.supabase.from('notas_progreso')
      .insert({ ...nota, fecha: new Date() })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Obtener notas de una sesión
  async getNotasBySesion(sesionId: string): Promise<NotaProgreso[]> {
    const { data, error } = await this.supabase.from('notas_progreso')
      .select('*')
      .eq('sesion_id', sesionId)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return data;
  }

  // Obtener notas de un paciente
  async getNotasByPaciente(pacienteId: string): Promise<NotaProgreso[]> {
    const { data, error } = await this.supabase.from('notas_progreso')
      .select(`
        *,
        sesion:sesiones!inner(paciente_id)
      `)
      .eq('sesion.paciente_id', pacienteId)
      .order('fecha', { ascending: false });

    if (error) throw error;
    return data;
  }

  // === ESTADÍSTICAS ===

  // Obtener resumen de sesiones
  async getResumenSesiones(usuarioId: string, tipo: 'doctor' | 'paciente') {
    const column = tipo === 'doctor' ? 'doctor_id' : 'paciente_id';

    const { data, error } = await this.supabase.from('sesiones')
      .select('estado')
      .eq(column, usuarioId);

    if (error) throw error;

    return {
      total: data.length,
      programadas: data.filter(s => s.estado === 'programada').length,
      completadas: data.filter(s => s.estado === 'completada').length,
      canceladas: data.filter(s => s.estado === 'cancelada').length
    };
  }

  // === HELPERS ===

  private transformSesiones(data: any[]): SesionConRelaciones[] {
    return data.map(s => this.transformSesion(s));
  }

  private transformSesion(data: any): SesionConRelaciones {
    return {
      ...data,
      fecha: new Date(data.fecha),
      fecha_creacion: new Date(data.fecha_creacion),
      fecha_actualizacion: new Date(data.fecha_actualizacion)
    };
  }
}
