import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ChatService } from '../../../core/services/chat.service';
import { ChatConParticipantes, MensajeConRemitente } from '../../../core/models/mensaje.model';

@Component({
  selector: 'app-chat-doctor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-doctor.component.html',
  styleUrls: ['./chat-doctor.component.css']
})
export class ChatDoctorComponent implements OnInit, OnDestroy {
  chats: ChatConParticipantes[] = [];
  chatActual: ChatConParticipantes | null = null;
  mensajes: MensajeConRemitente[] = [];
  nuevoMensaje = '';
  mostrarMenuDoctor = false;

  constructor(
    private authService: AuthService,
    private chatService: ChatService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarChats();
  }

  ngOnDestroy() {
    this.chatService.clearMensajes();
  }

  async cargarChats() {
    const doctor = this.authService.getCurrentUser();
    if (!doctor) return;

    try {
      this.chats = await this.chatService.getChatsByUsuario(doctor.id);
    } catch (error) {
      console.error('Error cargando chats:', error);
    }
  }

  async seleccionarChat(chat: ChatConParticipantes) {
    this.chatActual = chat;

    try {
      await this.chatService.loadMensajes(chat.id);

      const doctor = this.authService.getCurrentUser();
      if (doctor) {
        await this.chatService.marcarComoLeidos(chat.id, doctor.id);
      }

      this.chatService.initRealtimeListener(chat.id);

      this.chatService.mensajes$.subscribe(mensajes => {
        this.mensajes = mensajes;
        setTimeout(() => this.scrollToBottom(), 100);
      });
    } catch (error) {
      console.error('Error cargando mensajes:', error);
    }
  }

  async enviarMensaje() {
    if (!this.nuevoMensaje.trim() || !this.chatActual) return;

    const doctor = this.authService.getCurrentUser();
    if (!doctor) return;

    try {
      await this.chatService.enviarMensaje(
        this.chatActual.id,
        doctor.id,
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

  obtenerNombreContacto(chat: ChatConParticipantes): string {
    const doctor = this.authService.getCurrentUser();
    if (!doctor) return '';

    const esParticipante1 = chat.participante1_id === doctor.id;
    const contacto = esParticipante1 ? chat.participante2 : chat.participante1;
    return `${contacto.nombre} ${contacto.apellido}`;
  }

  obtenerAvatarContacto(chat: ChatConParticipantes): string {
    const doctor = this.authService.getCurrentUser();
    if (!doctor) return 'https://via.placeholder.com/40';

    const esParticipante1 = chat.participante1_id === doctor.id;
    const contacto = esParticipante1 ? chat.participante2 : chat.participante1;
    return contacto.avatar_url || 'https://via.placeholder.com/40';
  }

  formatearHora(fecha: Date): string {
    return new Date(fecha).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  esMensajePropio(mensaje: MensajeConRemitente): boolean {
    const doctor = this.authService.getCurrentUser();
    return mensaje.remitente_id === doctor?.id;
  }

  toggleMenuDoctor() { this.mostrarMenuDoctor = !this.mostrarMenuDoctor; }
  cerrarSesion() { this.authService.logout(); }
  navegarAHome() { this.router.navigate(['/doctor']); }
}
