import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseAnonKey
    );
  }

  // Getter del cliente Supabase
  get client(): SupabaseClient {
    return this.supabase;
  }

  // Auth - Obtener usuario actual
  getCurrentUser(): Promise<User | null> {
    return this.supabase.auth.getUser().then(({ data }) => data.user);
  }

  // Auth - Obtener sesión actual
  async getSession() {
    const { data } = await this.supabase.auth.getSession();
    return data.session;
  }

  // Auth - Escuchar cambios de auth
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return this.supabase.auth.onAuthStateChange(callback);
  }

  // Realtime - Suscribirse a cambios en una tabla
  subscribeToTable(
    table: string,
    event: 'INSERT' | 'UPDATE' | 'DELETE' | '*',
    callback: (payload: any) => void
  ) {
    return this.supabase
      .channel(`${table}_changes`)
      .on('postgres_changes', { event, schema: 'public', table }, callback)
      .subscribe();
  }

  // Realtime - Suscribirse a un canal específico
  subscribeToChannel(channelName: string) {
    return this.supabase.channel(channelName);
  }

  // Storage - Subir archivo
  async uploadFile(bucket: string, path: string, file: File) {
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;
    return data;
  }

  // Storage - Obtener URL pública
  getPublicUrl(bucket: string, path: string): string {
    const { data } = this.supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  // Storage - Eliminar archivo
  async deleteFile(bucket: string, path: string) {
    const { error } = await this.supabase.storage
      .from(bucket)
      .remove([path]);

    if (error) throw error;
  }

  // Database - Query genérica
  from(table: string) {
    return this.supabase.from(table);
  }

  // Database - RPC (llamar funciones)
  async rpc(functionName: string, params?: any) {
    const { data, error } = await this.supabase.rpc(functionName, params);
    if (error) throw error;
    return data;
  }
}
