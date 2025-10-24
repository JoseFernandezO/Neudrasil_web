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
      // Primero obtener el doctor_asignado_id
      const { data: pacienteData, error: pacienteError } = await this.supabase
        .from('pacientes')
        .select('doctor_asignado_id')
        .eq('id', usuario.id)
        .single();

      if (pacienteError || !pacienteData?.doctor_asignado_id) {
        console.error('Error obteniendo paciente:', pacienteError);
        this.loading = false;
        return;
      }

      // ✅ CORREGIDO: Consulta sin años_experiencia
      const { data: doctorData, error: doctorError } = await this.supabase
        .from('doctors')
        .select(`
          id,
          especialidad,
          cedula_profesional,
          profiles!inner(
            nombre,
            apellido,
            email,
            telefono,
            avatar_url
          )
        `)
        .eq('id', pacienteData.doctor_asignado_id)
        .single();

      if (doctorError || !doctorData) {
        console.error('Error obteniendo doctor:', doctorError);
        this.loading = false;
        return;
      }

      console.log('Datos del doctor obtenidos:', doctorData);

      // ✅ Parsear los datos - profiles siempre viene como array con inner join
      const profiles = doctorData.profiles as any;
      const profile = Array.isArray(profiles) ? profiles[0] : profiles;

      if (!profile) {
        console.error('No se encontró el perfil del doctor');
        this.loading = false;
        return;
      }

      // ✅ Crear el objeto Doctor
      this.doctor = {
        id: doctorData.id,
        email: profile.email,
        nombre: profile.nombre,
        apellido: profile.apellido,
        telefono: profile.telefono,
        tipo: 'doctor',
        avatar_url: profile.avatar_url,
        fecha_registro: new Date(),
        activo: true,
        especialidad: doctorData.especialidad,
        cedula_profesional: doctorData.cedula_profesional,
        años_experiencia: 0 // Campo opcional - valor por defecto
      };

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
