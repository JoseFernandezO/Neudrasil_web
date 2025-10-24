import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { Paciente } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-lista-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lista-pacientes.component.html',
  styleUrls: ['./lista-pacientes.component.css']
})
export class ListaPacientesComponent implements OnInit {
  pacientes: Paciente[] = [];
  pacientesFiltrados: Paciente[] = [];
  mostrarMenuDoctor = false;
  loading = true;

  filtros = {
    busqueda: '',
    ordenar: 'nombre' // nombre, fecha_registro
  };

  constructor(
    private authService: AuthService,
    private supabase: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarPacientes();
  }

  async cargarPacientes() {
    const doctor = this.authService.getCurrentUser();
    if (!doctor) return;

    try {
      const { data, error } = await this.supabase.from('pacientes')
        .select(`
          id,
          fecha_nacimiento,
          direccion,
          doctor_asignado_id,
          profiles!inner(
            nombre,
            apellido,
            email,
            telefono,
            avatar_url,
            fecha_registro
          )
        `)
        .eq('doctor_asignado_id', doctor.id);

      if (error) throw error;

      this.pacientes = data.map(p => ({
        id: p.id,
        email: p.profiles[0].email,      // Agrega [0]
        nombre: p.profiles[0].nombre,
        apellido: p.profiles[0].apellido,
        telefono: p.profiles[0].telefono,
        tipo: 'paciente',
        avatar_url: p.profiles[0].avatar_url,
        fecha_registro: new Date(p.profiles[0].fecha_registro),
        activo: true,
        fecha_nacimiento: new Date(p.fecha_nacimiento),
        direccion: p.direccion
      }));

      this.aplicarFiltros();
    } catch (error) {
      console.error('Error cargando pacientes:', error);
    } finally {
      this.loading = false;
    }
  }

  aplicarFiltros() {
    this.pacientesFiltrados = this.pacientes.filter(p => {
      if (this.filtros.busqueda.trim()) {
        const busqueda = this.filtros.busqueda.toLowerCase();
        const nombreCompleto = `${p.nombre} ${p.apellido}`.toLowerCase();
        return nombreCompleto.includes(busqueda) || p.email.toLowerCase().includes(busqueda);
      }
      return true;
    });

    this.ordenarPacientes();
  }

  ordenarPacientes() {
    if (this.filtros.ordenar === 'nombre') {
      this.pacientesFiltrados.sort((a, b) =>
        `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`)
      );
    } else if (this.filtros.ordenar === 'fecha_registro') {
      this.pacientesFiltrados.sort((a, b) =>
        b.fecha_registro.getTime() - a.fecha_registro.getTime()
      );
    }
  }

  verExpediente(pacienteId: string) {
    this.router.navigate(['/doctor/expediente', pacienteId]);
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

  toggleMenuDoctor() { this.mostrarMenuDoctor = !this.mostrarMenuDoctor; }
  cerrarSesion() { this.authService.logout(); }
  navegarAHome() { this.router.navigate(['/doctor']); }
}
