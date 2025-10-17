import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { SupabaseService } from './supabase.service';
import { Usuario, Doctor, Paciente, TipoUsuario } from '../models/usuario.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<Usuario | null>(null);
  public currentUser$: Observable<Usuario | null> = this.currentUserSubject.asObservable();

  constructor(
    private supabase: SupabaseService,
    private router: Router
  ) {
    this.initAuthListener();
  }

  // Inicializar listener de cambios de auth
  private initAuthListener() {
    this.supabase.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        await this.loadUserProfile(session.user.id);
      } else {
        this.currentUserSubject.next(null);
      }
    });

    // Cargar usuario al iniciar si hay sesión
    this.loadCurrentUser();
  }

  // Cargar usuario actual
  async loadCurrentUser() {
    const user = await this.supabase.getCurrentUser();
    if (user) {
      await this.loadUserProfile(user.id);
    }
  }

  // Cargar perfil completo del usuario
  private async loadUserProfile(userId: string) {
    try {
      const { data, error } = await this.supabase.from('profiles')
        .select('*, doctor:doctors(*), paciente:pacientes(*)')
        .eq('id', userId)
        .single();

      if (error) throw error;

      const usuario: Usuario = {
        id: data.id,
        email: data.email,
        nombre: data.nombre,
        apellido: data.apellido,
        telefono: data.telefono,
        tipo: data.tipo,
        avatar_url: data.avatar_url,
        fecha_registro: new Date(data.fecha_registro),
        activo: data.activo
      };

      this.currentUserSubject.next(usuario);
    } catch (error) {
      console.error('Error cargando perfil:', error);
      this.currentUserSubject.next(null);
    }
  }

  // Login
  async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      await this.loadUserProfile(data.user.id);

      const user = this.currentUserSubject.value;
      if (user) {
        this.redirectByUserType(user.tipo);
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Registro
  async register(
    email: string,
    password: string,
    userData: {
      nombre: string;
      apellido: string;
      telefono: string;
      tipo: TipoUsuario;
      especialidad?: string;
      cedula_profesional?: string;
      fecha_nacimiento?: Date;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Crear usuario en auth
      const { data: authData, error: authError } = await this.supabase.client.auth.signUp({
        email,
        password
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No se pudo crear el usuario');

      // 2. Crear perfil
      const { error: profileError } = await this.supabase.from('profiles').insert({
        id: authData.user.id,
        email,
        nombre: userData.nombre,
        apellido: userData.apellido,
        telefono: userData.telefono,
        tipo: userData.tipo
      });

      if (profileError) throw profileError;

      // 3. Crear registro específico (doctor o paciente)
      if (userData.tipo === 'doctor') {
        const { error: doctorError } = await this.supabase.from('doctors').insert({
          id: authData.user.id,
          especialidad: userData.especialidad || '',
          cedula_profesional: userData.cedula_profesional || ''
        });

        if (doctorError) throw doctorError;
      } else {
        const { error: pacienteError } = await this.supabase.from('pacientes').insert({
          id: authData.user.id,
          fecha_nacimiento: userData.fecha_nacimiento
        });

        if (pacienteError) throw pacienteError;
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Logout
  async logout() {
    try {
      await this.supabase.client.auth.signOut();
      this.currentUserSubject.next(null);
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }

  // Obtener usuario actual (síncrono)
  getCurrentUser(): Usuario | null {
    return this.currentUserSubject.value;
  }

  // Verificar si está autenticado
  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  // Verificar si es doctor
  isDoctor(): boolean {
    return this.currentUserSubject.value?.tipo === 'doctor';
  }

  // Verificar si es paciente
  isPaciente(): boolean {
    return this.currentUserSubject.value?.tipo === 'paciente';
  }

  // Redirigir según tipo de usuario
  private redirectByUserType(tipo: TipoUsuario) {
    if (tipo === 'doctor') {
      this.router.navigate(['/doctor']);
    } else {
      this.router.navigate(['/paciente']);
    }
  }

  // Actualizar perfil
  async updateProfile(updates: Partial<Usuario>): Promise<{ success: boolean; error?: string }> {
    try {
      const user = this.getCurrentUser();
      if (!user) throw new Error('No hay usuario autenticado');

      const { error } = await this.supabase.from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;

      await this.loadUserProfile(user.id);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  // Cambiar contraseña
  async changePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.supabase.client.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}
