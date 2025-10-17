import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { SesionConRelaciones, EstadoSesion } from '../../../core/models/sesion.model';

@Component({
  selector: 'app-mis-sesiones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mis-sesiones.component.html',
  styleUrls: ['./mis-sesiones.component.css']
})
export class MisSesionesComponent implements OnInit {
  sesiones: SesionConRelaciones[] = [];
  sesionesFiltradas: SesionConRelaciones[] = [];

  filtros = {
    estado: 'todas',
    busqueda: ''
  };

  mostrarMenuUsuario = false;

  constructor(
    private authService: AuthService,
    private sesionesService: SesionesService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarSesiones();
  }

  async cargarSesiones() {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      this.sesiones = await this.sesionesService.getSesionesByPaciente(usuario.id);
      this.aplicarFiltros();
    } catch (error) {
      console.error('Error cargando sesiones:', error);
    }
  }

  aplicarFiltros() {
    this.sesionesFiltradas = this.sesiones.filter(sesion => {
      if (this.filtros.estado !== 'todas' && sesion.estado !== this.filtros.estado) {
        return false;
      }

      if (this.filtros.busqueda.trim()) {
        const busqueda = this.filtros.busqueda.toLowerCase();
        const doctorNombre = `${sesion.doctor.nombre} ${sesion.doctor.apellido}`.toLowerCase();
        return doctorNombre.includes(busqueda) ||
          sesion.diagnostico.toLowerCase().includes(busqueda);
      }

      return true;
    });
  }

  limpiarFiltros() {
    this.filtros = { estado: 'todas', busqueda: '' };
    this.aplicarFiltros();
  }

  navegarAHome() {
    this.router.navigate(['/paciente']);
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

  toggleMenuUsuario() {
    this.mostrarMenuUsuario = !this.mostrarMenuUsuario;
  }

  cerrarSesion() {
    this.authService.logout();
  }

  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  obtenerClaseEstado(estado: EstadoSesion): string {
    return `estado-${estado}`;
  }

  obtenerTextoEstado(estado: EstadoSesion): string {
    const textos = {
      programada: 'Programada',
      completada: 'Completada',
      cancelada: 'Cancelada',
      no_asistio: 'No Asistió'
    };
    return textos[estado];
  }
}
