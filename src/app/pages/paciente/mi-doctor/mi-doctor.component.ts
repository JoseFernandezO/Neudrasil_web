import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { Doctor } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-mi-doctor',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './mi-doctor.component.html',
  styleUrls: ['./mi-doctor.component.css']
})
export class MiDoctorComponent implements OnInit {
  doctor: Doctor | null = null;
  mostrarMenuUsuario = false;
  loading = true;

  // Datos simulados - en producción vendrían de la BD
  horarioAtencion = [
    { dia: 'Lunes', horario: '08:00 - 18:00' },
    { dia: 'Martes', horario: '08:00 - 18:00' },
    { dia: 'Miércoles', horario: '08:00 - 14:00' },
    { dia: 'Jueves', horario: '08:00 - 18:00' },
    { dia: 'Viernes', horario: '08:00 - 16:00' }
  ];

  especialidades = [
    'Neurorehabilitación',
    'Terapia Cognitivo-Conductual',
    'Rehabilitación Neuropsicológica'
  ];

  constructor(
    private authService: AuthService,
    private supabase: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarDatosDoctor();
  }

  async cargarDatosDoctor() {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      // Obtener datos del paciente con su doctor asignado
      const { data, error } = await this.supabase.from('pacientes')
        .select(`
          doctor_asignado_id,
          doctor:doctors!pacientes_doctor_asignado_id_fkey(
            id,
            especialidad,
            cedula_profesional,
            años_experiencia,
            profiles!doctors_id_fkey(
              nombre,
              apellido,
              email,
              telefono,
              avatar_url
            )
          )
        `)
        .eq('id', usuario.id)
        .single();

      if (error) throw error;

      if (data?.doctor) {
        this.doctor = {
          id: data.doctor.id,
          email: data.doctor.profiles.email,
          nombre: data.doctor.profiles.nombre,
          apellido: data.doctor.profiles.apellido,
          telefono: data.doctor.profiles.telefono,
          tipo: 'doctor',
          avatar_url: data.doctor.profiles.avatar_url,
          fecha_registro: new Date(),
          activo: true,
          especialidad: data.doctor.especialidad,
          cedula_profesional: data.doctor.cedula_profesional,
          años_experiencia: data.doctor.años_experiencia || 0
        };
      }
    } catch (error) {
      console.error('Error cargando datos del doctor:', error);
    } finally {
      this.loading = false;
    }
  }

  enviarMensaje() {
    this.router.navigate(['/paciente/chat']);
  }

  agendarCita() {
    this.router.navigate(['/paciente/agendar-cita']);
  }

  navegarAHome() { this.router.navigate(['/paciente']); }
  navegarAMisSesiones() { this.router.navigate(['/paciente/mis-sesiones']); }
  navegarAMiProgreso() { this.router.navigate(['/paciente/mi-progreso']); }
  navegarANotificaciones() { this.router.navigate(['/paciente/notificaciones']); }
  navegarAChat() { this.router.navigate(['/paciente/chat']); }
  toggleMenuUsuario() { this.mostrarMenuUsuario = !this.mostrarMenuUsuario; }
  cerrarSesion() { this.authService.logout(); }
}
