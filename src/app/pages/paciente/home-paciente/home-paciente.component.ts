import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { SesionConRelaciones } from '../../../core/models/sesion.model';
import { Usuario } from '../../../core/models/usuario.model';
import { BotonAlertaComponent } from '../../../shared/components/boton-alerta/boton-alerta.component';

@Component({
  selector: 'app-home-paciente',
  standalone: true,
  imports: [CommonModule, BotonAlertaComponent],
  templateUrl: './home-paciente.component.html',
  styleUrls: ['./home-paciente.component.css']
})
export class HomePacienteComponent implements OnInit {
  usuario: Usuario | null = null;
  mostrarMenuUsuario = false;

  // Datos del dashboard
  proximasSesiones: SesionConRelaciones[] = [];
  estadisticas = {
    sesionesCompletadas: 0,
    proximasSesiones: 0,
    notificacionesPendientes: 0
  };

  fechaHoy = new Date();
  loading = true;

  constructor(
    private authService: AuthService,
    private sesionesService: SesionesService,
    private notificacionesService: NotificacionesService,
    private router: Router
  ) {}

  async ngOnInit() {
    this.usuario = this.authService.getCurrentUser();
    if (this.usuario) {
      await this.cargarDatos();
    } else {
      this.router.navigate(['/login']);
    }
  }

  async cargarDatos() {
    if (!this.usuario) return;

    try {
      // Cargar próximas sesiones
      this.proximasSesiones = await this.sesionesService.getSesionesProximas(
        this.usuario.id,
        'paciente',
        3
      );

      // Cargar estadísticas
      const resumen = await this.sesionesService.getResumenSesiones(
        this.usuario.id,
        'paciente'
      );

      // Cargar notificaciones
      await this.notificacionesService.loadNotificaciones(this.usuario.id);

      this.estadisticas = {
        sesionesCompletadas: resumen.completadas,
        proximasSesiones: resumen.programadas,
        notificacionesPendientes: this.notificacionesService.getNoLeidasCount()
      };
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      this.loading = false;
    }
  }

  // Navegación
  navegarAMisSesiones() {
    this.router.navigate(['/paciente/mis-sesiones']);
  }

  navegarAMiProgreso() {
    this.router.navigate(['/paciente/mi-progreso']);
  }

  navegarAMiDoctor() {
    this.router.navigate(['/paciente/mi-doctor']);
  }

  navegarANotificaciones() {
    this.router.navigate(['/paciente/notificaciones']);
  }

  navegarAChat() {
    this.router.navigate(['/paciente/chat']);
  }

  navegarAAgendarCita() {
    this.router.navigate(['/paciente/agendar-cita']);
  }

  // Menú usuario
  toggleMenuUsuario() {
    this.mostrarMenuUsuario = !this.mostrarMenuUsuario;
  }

  cerrarSesion() {
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
      this.authService.logout();
    }
  }

  // Formateo
  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  obtenerDiaSemana(): string {
    return this.fechaHoy.toLocaleDateString('es-ES', { weekday: 'long' });
  }
}
