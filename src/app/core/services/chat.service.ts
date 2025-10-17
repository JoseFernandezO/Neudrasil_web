import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SupabaseService } from './supabase.service';
import {
  Chat,
  ChatConParticipantes,
  Mensaje,
  MensajeConRemitente,
  TipoChat
} from '../models/mensaje.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private mensajesSubject = new BehaviorSubject<MensajeConRemitente[]>([]);
  public mensajes$ = this.mensajesSubject.asObservable();

  private chatsSubject = new BehaviorSubject<ChatConParticipantes[]>([]);
  public chats$ = this.chatsSubject.asObservable();

  private currentChatId: string | null = null;

  constructor(private supabase: SupabaseService) {}

  // Inicializar listener de mensajes en tiempo real
  initRealtimeListener(chatId: string) {
    this.currentChatId = chatId;

    this.supabase.subscribeToTable('mensajes', 'INSERT', async (payload) => {
      if (payload.new.chat_id === chatId) {
        await this.loadMensajes(chatId);
      }
    });
  }

  // Obtener o crear chat entre dos usuarios
  async getOrCreateChat(usuario1Id: string, usuario2Id: string, tipo: TipoChat): Promise<Chat> {
    // Buscar chat existente
    const { data: existingChat, error: searchError } = await this.supabase.from('chats')
      .select('*')
      .or(`and(participante1_id.eq.${usuario1Id},participante2_id.eq.${usuario2Id}),and(participante1_id.eq.${usuario2Id},participante2_id.eq.${usuario1Id})`)
      .eq('tipo', tipo)
      .single();

    if (existingChat) return existingChat;

    // Crear nuevo chat
    const { data: newChat, error: createError } = await this.supabase.from('chats')
      .insert({
        tipo,
        participante1_id: usuario1Id,
        participante2_id: usuario2Id,
        activo: true
      })
      .select()
      .single();

    if (createError) throw createError;
    return newChat;
  }

  // Obtener chats del usuario
  async getChatsByUsuario(usuarioId: string): Promise<ChatConParticipantes[]> {
    const { data, error } = await this.supabase.from('chats')
      .select(`
        *,
        participante1:profiles!chats_participante1_id_fkey(*),
        participante2:profiles!chats_participante2_id_fkey(*)
      `)
      .or(`participante1_id.eq.${usuarioId},participante2_id.eq.${usuarioId}`)
      .eq('activo', true)
      .order('fecha_ultimo_mensaje', { ascending: false, nullsFirst: false });

    if (error) throw error;

    // Contar mensajes no leídos por chat
    const chatsConCount = await Promise.all(
      data.map(async (chat) => {
        const count = await this.contarMensajesNoLeidos(chat.id, usuarioId);
        return {
          ...chat,
          mensajes_no_leidos: count,
          fecha_creacion: new Date(chat.fecha_creacion),
          fecha_ultimo_mensaje: chat.fecha_ultimo_mensaje ? new Date(chat.fecha_ultimo_mensaje) : undefined
        };
      })
    );

    this.chatsSubject.next(chatsConCount);
    return chatsConCount;
  }

  // Cargar mensajes de un chat
  async loadMensajes(chatId: string) {
    const { data, error } = await this.supabase.from('mensajes')
      .select(`
        *,
        remitente:profiles!mensajes_remitente_id_fkey(*)
      `)
      .eq('chat_id', chatId)
      .order('fecha_envio', { ascending: true });

    if (error) throw error;

    const mensajes = data.map(m => ({
      ...m,
      fecha_envio: new Date(m.fecha_envio),
      fecha_edicion: m.fecha_edicion ? new Date(m.fecha_edicion) : undefined
    }));

    this.mensajesSubject.next(mensajes);
  }

  // Enviar mensaje
  async enviarMensaje(chatId: string, remitenteId: string, contenido: string) {
    const { data, error } = await this.supabase.from('mensajes')
      .insert({
        chat_id: chatId,
        remitente_id: remitenteId,
        contenido,
        leido: false,
        editado: false
      })
      .select()
      .single();

    if (error) throw error;

    // Actualizar último mensaje del chat
    await this.supabase.from('chats')
      .update({
        ultimo_mensaje: contenido.substring(0, 100),
        fecha_ultimo_mensaje: new Date()
      })
      .eq('id', chatId);

    return data;
  }

  // Marcar mensajes como leídos
  async marcarComoLeidos(chatId: string, usuarioId: string) {
    const { error } = await this.supabase.from('mensajes')
      .update({ leido: true })
      .eq('chat_id', chatId)
      .neq('remitente_id', usuarioId)
      .eq('leido', false);

    if (error) throw error;
  }

  // Editar mensaje
  async editarMensaje(mensajeId: string, nuevoContenido: string) {
    const { error } = await this.supabase.from('mensajes')
      .update({
        contenido: nuevoContenido,
        editado: true,
        fecha_edicion: new Date()
      })
      .eq('id', mensajeId);

    if (error) throw error;
  }

  // Contar mensajes no leídos
  async contarMensajesNoLeidos(chatId: string, usuarioId: string): Promise<number> {
    const { count, error } = await this.supabase.from('mensajes')
      .select('*', { count: 'exact', head: true })
      .eq('chat_id', chatId)
      .neq('remitente_id', usuarioId)
      .eq('leido', false);

    if (error) return 0;
    return count || 0;
  }

  // Limpiar mensajes actuales
  clearMensajes() {
    this.mensajesSubject.next([]);
    this.currentChatId = null;
  }
}
