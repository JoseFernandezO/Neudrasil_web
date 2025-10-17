import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { TipoSesion } from '../../../core/models/sesion.model';

@Component({
  selector: 'app-agendar-cita',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agendar-cita.component.html',
  styleUrls: ['./agendar-cita.component.css']
})
export class AgendarCitaComponent implements OnInit {
  mostrarMenuUsuario = false;
  loading = false;
  errorMessage = '';
  successMessage = '';

  // Formulario
  fechaCita = '';
  horaCita = '';
  duracion: number = 60;
  tipo: TipoSesion = 'sesion';
  motivo = '';

  // Horarios disponibles (simulado - en producción vendría del backend)
  horariosDisponibles = [
    '08:00', '09:00', '10:00', '11:00', '12:00',
    '14:00', '15:00', '16:00', '17:00', '18:00'
  ];

  constructor(
    private authService: AuthService,
    private sesionesService: SesionesService,
    private notificacionesService: NotificacionesService,
    private router: Router
  ) {}

  ngOnInit() {
    // Establecer fecha mínima como mañana
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    this.fechaCita = tomorrow.toISOString().split('T')[0];
  }

  async onSubmit() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.validarFormulario()) return;

    this.loading = true;

    const usuario = this.authService.getCurrentUser();
    if (!usuario) {
      this.errorMessage = 'No hay sesión activa';
      this.loading = false;
      return;
    }

    try {
      // Crear solicitud de sesión
      const fechaHora = new Date(`${this.fechaCita}T${this.horaCita}`);

      await this.sesionesService.crearSesion({
        doctor_id: 'doctor-id-placeholder', // En producción obtener del perfil del paciente
        paciente_id: usuario.id,
        fecha: fechaHora,
        hora: this.horaCita,
        duracion: this.duracion,
        tipo: this.tipo,
        estado: 'programada',
        diagnostico: 'Pendiente de evaluación',
        notas: this.motivo
      });

      // Crear notificación para el doctor
      await this.notificacionesService.crear({
        tipo: 'mensaje_doctor',
        remitente_id: usuario.id,
        destinatario_id: 'doctor-id-placeholder',
        titulo: 'Nueva Solicitud de Cita',
        mensaje: `${usuario.nombre} ha solicitado una cita para el ${this.formatearFecha(fechaHora)}`,
        area: 'general',
        prioridad: 'media'
      });

      this.successMessage = 'Solicitud enviada exitosamente. Tu doctor la revisará pronto.';

      setTimeout(() => {
        this.router.navigate(['/paciente/mis-sesiones']);
      }, 2000);

    } catch (error) {
      console.error('Error creando cita:', error);
      this.errorMessage = 'Error al enviar la solicitud. Intenta nuevamente.';
    } finally {
      this.loading = false;
    }
  }

  validarFormulario(): boolean {
    if (!this.fechaCita || !this.horaCita) {
      this.errorMessage = 'Por favor completa todos los campos obligatorios';
      return false;
    }

    if (!this.motivo.trim()) {
      this.errorMessage = 'Por favor describe el motivo de la cita';
      return false;
    }

    return true;
  }

  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  navegarAHome() { this.router.navigate(['/paciente']); }
  navegarAMisSesiones() { this.router.navigate(['/paciente/mis-sesiones']); }
  navegarAMiProgreso() { this.router.navigate(['/paciente/mi-progreso']); }
  navegarAMiDoctor() { this.router.navigate(['/paciente/mi-doctor']); }
  navegarANotificaciones() { this.router.navigate(['/paciente/notificaciones']); }
  navegarAChat() { this.router.navigate(['/paciente/chat']); }
  toggleMenuUsuario() { this.mostrarMenuUsuario = !this.mostrarMenuUsuario; }
  cerrarSesion() { this.authService.logout(); }
}
