import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { NotaProgreso } from '../../../core/models/sesion.model';

@Component({
  selector: 'app-mi-progreso',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './mi-progreso.component.html',
  styleUrls: ['./mi-progreso.component.css']
})
export class MiProgresoComponent implements OnInit {
  notas: NotaProgreso[] = [];
  mostrarMenuUsuario = false;

  estadisticas = {
    totalSesiones: 0,
    sesionesCompletadas: 0,
    mesActual: 0,
    porcentajeAsistencia: 0
  };

  constructor(
    private authService: AuthService,
    private sesionesService: SesionesService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarProgreso();
  }

  async cargarProgreso() {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      // Cargar notas de progreso
      this.notas = await this.sesionesService.getNotasByPaciente(usuario.id);

      // Cargar estadísticas
      const resumen = await this.sesionesService.getResumenSesiones(usuario.id, 'paciente');

      this.estadisticas = {
        totalSesiones: resumen.total,
        sesionesCompletadas: resumen.completadas,
        mesActual: resumen.programadas,
        porcentajeAsistencia: resumen.total > 0
          ? Math.round((resumen.completadas / resumen.total) * 100)
          : 0
      };
    } catch (error) {
      console.error('Error cargando progreso:', error);
    }
  }

  navegarAHome() { this.router.navigate(['/paciente']); }
  navegarAMisSesiones() { this.router.navigate(['/paciente/mis-sesiones']); }
  navegarAMiDoctor() { this.router.navigate(['/paciente/mi-doctor']); }
  navegarANotificaciones() { this.router.navigate(['/paciente/notificaciones']); }
  navegarAChat() { this.router.navigate(['/paciente/chat']); }

  toggleMenuUsuario() { this.mostrarMenuUsuario = !this.mostrarMenuUsuario; }
  cerrarSesion() { this.authService.logout(); }

  formatearFecha(fecha: Date): string {
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  obtenerIconoTipo(tipo: string): string {
    const iconos = {
      evaluacion: '📊',
      observacion: '👁️',
      objetivo: '🎯',
      plan: '📋'
    };
    return iconos[tipo as keyof typeof iconos] || '📝';
  }

  obtenerClaseTipo(tipo: string): string {
    return `tipo-${tipo}`;
  }
}
