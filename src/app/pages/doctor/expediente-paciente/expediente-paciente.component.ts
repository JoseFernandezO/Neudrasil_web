import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { SesionConRelaciones, NotaProgreso } from '../../../core/models/sesion.model';
import { Paciente } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-expediente',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './expediente-paciente.component.html',
  styleUrls: ['./expediente-paciente.component.css']
})
export class ExpedienteComponent implements OnInit {
  pacienteId: string = '';
  paciente: Paciente | null = null;
  sesiones: SesionConRelaciones[] = [];
  notas: NotaProgreso[] = [];
  mostrarMenuDoctor = false;
  loading = true;

  // Modal agregar nota
  mostrarModalNota = false;
  nuevaNota = {
    tipo: 'observacion' as 'evaluacion' | 'observacion' | 'objetivo' | 'plan',
    contenido: '',
    sesion_id: ''
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private sesionesService: SesionesService,
    private supabase: SupabaseService
  ) {}

  async ngOnInit() {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    if (this.pacienteId) {
      await this.cargarDatosPaciente();
    }
  }

  async cargarDatosPaciente() {
    try {
      // Cargar datos del paciente
      const { data: pacienteData } = await this.supabase.from('pacientes')
        .select(`
          id,
          fecha_nacimiento,
          direccion,
          contacto_emergencia,
          telefono_emergencia,
          profiles!inner(
            nombre,
            apellido,
            email,
            telefono,
            avatar_url
          )
        `)
        .eq('id', this.pacienteId)
        .single();

      if (pacienteData) {
        this.paciente = {
          id: pacienteData.id,
          email: pacienteData.profiles[0].email,      // Agrega [0]
          nombre: pacienteData.profiles[0].nombre,
          apellido: pacienteData.profiles[0].apellido,
          telefono: pacienteData.profiles[0].telefono,
          tipo: 'paciente',
          avatar_url: pacienteData.profiles[0].avatar_url,
          fecha_registro: new Date(),
          activo: true,
          fecha_nacimiento: new Date(pacienteData.fecha_nacimiento),
          direccion: pacienteData.direccion,
          contacto_emergencia: pacienteData.contacto_emergencia,
          telefono_emergencia: pacienteData.telefono_emergencia
        };
      }

      // Cargar sesiones
      this.sesiones = await this.sesionesService.getSesionesByPaciente(this.pacienteId);

      // Cargar notas de progreso
      this.notas = await this.sesionesService.getNotasByPaciente(this.pacienteId);

    } catch (error) {
      console.error('Error cargando expediente:', error);
    } finally {
      this.loading = false;
    }
  }

  abrirModalNota(sesionId?: string) {
    this.nuevaNota.sesion_id = sesionId || '';
    this.mostrarModalNota = true;
  }

  cerrarModalNota() {
    this.mostrarModalNota = false;
    this.nuevaNota = {
      tipo: 'observacion',
      contenido: '',
      sesion_id: ''
    };
  }

  async guardarNota() {
    if (!this.nuevaNota.contenido.trim()) return;

    const doctor = this.authService.getCurrentUser();
    if (!doctor) return;

    try {
      await this.sesionesService.agregarNotaProgreso({
        sesion_id: this.nuevaNota.sesion_id,
        doctor_id: doctor.id,
        tipo: this.nuevaNota.tipo,
        contenido: this.nuevaNota.contenido,
        privada: false
      });

      await this.cargarDatosPaciente();
      this.cerrarModalNota();
    } catch (error) {
      console.error('Error guardando nota:', error);
    }
  }

  calcularEdad(fechaNacimiento: Date): number {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  }

  formatearFecha(fecha: Date): string {
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  obtenerIconoTipo(tipo: string): string {
    const iconos: Record<string, string> = {
      evaluacion: '📊',
      observacion: '👁️',
      objetivo: '🎯',
      plan: '📋'
    };
    return iconos[tipo] || '📝';
  }

  volver() {
    this.router.navigate(['/doctor']);
  }

  toggleMenuDoctor() { this.mostrarMenuDoctor = !this.mostrarMenuDoctor; }
  cerrarSesion() { this.authService.logout(); }
}
