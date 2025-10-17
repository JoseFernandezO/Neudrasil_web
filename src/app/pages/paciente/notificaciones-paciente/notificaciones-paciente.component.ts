import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { NotificacionConRemitente } from '../../../core/models/notificacion.model';

@Component({
  selector: 'app-notificaciones-paciente',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notificaciones-paciente.component.html',
  styleUrls: ['./notificaciones-paciente.component.css']
})
export class NotificacionesPacienteComponent implements OnInit {
  notificaciones: NotificacionConRemitente[] = [];
  notificacionesFiltradas: NotificacionConRemitente[] = [];
  mostrarMenuUsuario = false;

  filtros = {
    tipo: 'todas',
    leida: 'todas'
  };

  noLeidas = 0;

  constructor(
    private authService: AuthService,
    private notificacionesService: NotificacionesService,
    private router: Router
  ) {}

  async ngOnInit() {
    const usuario = this.authService.getCurrentUser();
    if (usuario) {
      await this.notificacionesService.loadNotificaciones(usuario.id);
      this.notificacionesService.initRealtimeListener(usuario.id);
    }

    this.notificacionesService.notificaciones$.subscribe(notifs => {
      this.notificaciones = notifs;
      this.aplicarFiltros();
    });

    this.notificacionesService.noLeidasCount$.subscribe(count => {
      this.noLeidas = count;
    });
  }

  aplicarFiltros() {
    this.notificacionesFiltradas = this.notificaciones.filter(notif => {
      if (this.filtros.tipo !== 'todas' && notif.tipo !== this.filtros.tipo) return false;
      if (this.filtros.leida === 'no_leidas' && notif.leida) return false;
      if (this.filtros.leida === 'leidas' && !notif.leida) return false;
      return true;
    });
  }

  limpiarFiltros() {
    this.filtros = { tipo: 'todas', leida: 'todas' };
    this.aplicarFiltros();
  }

  async marcarComoLeida(notif: NotificacionConRemitente) {
    if (!notif.leida) {
      await this.notificacionesService.marcarComoLeida(notif.id);
    }
  }

  async marcarTodasComoLeidas() {
    const usuario = this.authService.getCurrentUser();
    if (usuario) {
      await this.notificacionesService.marcarTodasComoLeidas(usuario.id);
    }
  }

  async eliminarNotificacion(notif: NotificacionConRemitente) {
    if (confirm('¿Eliminar esta notificación?')) {
      await this.notificacionesService.eliminar(notif.id);
    }
  }

  formatearFecha(fecha: Date): string {
    const ahora = new Date();
    const diff = ahora.getTime() - new Date(fecha).getTime();
    const minutos = Math.floor(diff / 60000);
    const horas = Math.floor(diff / 3600000);
    const dias = Math.floor(diff / 86400000);

    if (minutos < 1) return 'Ahora';
    if (minutos < 60) return `Hace ${minutos} min`;
    if (horas < 24) return `Hace ${horas} h`;
    if (dias < 7) return `Hace ${dias} días`;

    return new Date(fecha).toLocaleDateString('es-ES');
  }

  obtenerClaseTipo(tipo: string): string {
    return `tipo-${tipo}`;
  }

  obtenerIconoTipo(tipo: string): string {
    const iconos: Record<string, string> = {
      cita_cancelada: '❌',
      cita_reprogramada: '🔄',
      mensaje_doctor: '💬',
      recordatorio: '⏰',
      sistema: '⚙️',
      alerta_urgente: '🚨',
      nueva_nota_progreso: '📝'
    };
    return iconos[tipo] || '📬';
  }

  navegarAHome() { this.router.navigate(['/paciente']); }
  navegarAMisSesiones() { this.router.navigate(['/paciente/mis-sesiones']); }
  navegarAMiProgreso() { this.router.navigate(['/paciente/mi-progreso']); }
  navegarAMiDoctor() { this.router.navigate(['/paciente/mi-doctor']); }
  navegarAChat() { this.router.navigate(['/paciente/chat']); }
  toggleMenuUsuario() { this.mostrarMenuUsuario = !this.mostrarMenuUsuario; }
  cerrarSesion() { this.authService.logout(); }
}
