import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ChatService } from '../../../core/services/chat.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { MensajeConRemitente } from '../../../core/models/mensaje.model';

@Component({
  selector: 'app-chat-paciente',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-paciente.component.html',
  styleUrls: ['./chat-paciente.component.css']
})
export class ChatPacienteComponent implements OnInit, OnDestroy {
  mensajes: MensajeConRemitente[] = [];
  nuevoMensaje = '';
  chatId: string | null = null;
  doctorId: string | null = null;
  mostrarMenuUsuario = false;
  loading = true;

  constructor(
    private authService: AuthService,
    private chatService: ChatService,
    private supabase: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.inicializarChat();
  }

  ngOnDestroy() {
    this.chatService.clearMensajes();
  }

  async inicializarChat() {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      // Obtener doctor asignado
      const { data: paciente } = await this.supabase.from('pacientes')
        .select('doctor_asignado_id')
        .eq('id', usuario.id)
        .single();

      if (!paciente?.doctor_asignado_id) {
        this.loading = false;
        return;
      }

      this.doctorId = paciente.doctor_asignado_id;

      // Obtener o crear chat
      const chat = await this.chatService.getOrCreateChat(
        usuario.id,
        this.doctorId!,
        'doctor_paciente'
      );

      this.chatId = chat.id;

      // Cargar mensajes
      await this.chatService.loadMensajes(this.chatId);

      // Marcar como leídos
      await this.chatService.marcarComoLeidos(this.chatId, usuario.id);

      // Suscribirse a nuevos mensajes
      this.chatService.initRealtimeListener(this.chatId);

      this.chatService.mensajes$.subscribe(mensajes => {
        this.mensajes = mensajes;
        setTimeout(() => this.scrollToBottom(), 100);
      });

    } catch (error) {
      console.error('Error inicializando chat:', error);
    } finally {
      this.loading = false;
    }
  }

  async enviarMensaje() {
    if (!this.nuevoMensaje.trim() || !this.chatId) return;

    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      await this.chatService.enviarMensaje(
        this.chatId,
        usuario.id,
        this.nuevoMensaje.trim()
      );

      this.nuevoMensaje = '';
    } catch (error) {
      console.error('Error enviando mensaje:', error);
    }
  }

  scrollToBottom() {
    const container = document.querySelector('.mensajes-container');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  formatearHora(fecha: Date): string {
    return new Date(fecha).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  esMensajePropio(mensaje: MensajeConRemitente): boolean {
    const usuario = this.authService.getCurrentUser();
    return mensaje.remitente_id === usuario?.id;
  }

  navegarAHome() { this.router.navigate(['/paciente']); }
  navegarAMisSesiones() { this.router.navigate(['/paciente/mis-sesiones']); }
  navegarAMiProgreso() { this.router.navigate(['/paciente/mi-progreso']); }
  navegarAMiDoctor() { this.router.navigate(['/paciente/mi-doctor']); }
  navegarANotificaciones() { this.router.navigate(['/paciente/notificaciones']); }
  toggleMenuUsuario() { this.mostrarMenuUsuario = !this.mostrarMenuUsuario; }
  cerrarSesion() { this.authService.logout(); }
}
