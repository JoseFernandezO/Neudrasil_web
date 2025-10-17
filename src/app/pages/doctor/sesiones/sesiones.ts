import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
}

interface Sesion {
  id: number;
  paciente: Paciente;
  fecha: Date;
  hora: string;
  duracion: number;
  tipo: 'sesion' | 'consulta' | 'seguimiento' | 'evaluacion';
  estado: 'programada' | 'completada' | 'cancelada' | 'no_asistio';
  diagnostico: string;
  notas: string;
  motivoCancelacion?: string;
}

interface FiltroSesiones {
  estado: string;
  tipo: string;
  fechaInicio: string;
  fechaFin: string;
  busqueda: string;
}

@Component({
  selector: 'app-sesiones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sesiones.html',
  styleUrls: ['./sesiones.css']
})
export class SesionesComponent implements OnInit {

  // Lista completa de sesiones
  sesiones: Sesion[] = [
    {
      id: 1,
      paciente: {
        id: 1,
        nombre: 'María',
        apellido: 'González',
        telefono: '+591 7555-1234',
        email: 'maria.gonzalez@email.com'
      },
      fecha: new Date(2025, 8, 1, 9, 0), // 1 sept 2025, 9:00 AM
      hora: '09:00',
      duracion: 60,
      tipo: 'sesion',
      estado: 'programada',
      diagnostico: 'Trastorno de Ansiedad Generalizada',
      notas: 'Primera sesión de terapia cognitivo-conductual'
    },
    {
      id: 2,
      paciente: {
        id: 2,
        nombre: 'Pedro',
        apellido: 'Rodríguez',
        telefono: '+591 7555-5678',
        email: 'pedro.rodriguez@email.com'
      },
      fecha: new Date(2025, 8, 1, 14, 30), // 1 sept 2025, 2:30 PM
      hora: '14:30',
      duracion: 45,
      tipo: 'consulta',
      estado: 'programada',
      diagnostico: 'Evaluación inicial',
      notas: 'Primera consulta para evaluación psicológica'
    },
    {
      id: 3,
      paciente: {
        id: 3,
        nombre: 'Ana',
        apellido: 'Martínez',
        telefono: '+591 7555-9876',
        email: 'ana.martinez@email.com'
      },
      fecha: new Date(2025, 7, 28, 10, 0), // 28 ago 2025, 10:00 AM
      hora: '10:00',
      duracion: 60,
      tipo: 'sesion',
      estado: 'completada',
      diagnostico: 'Depresión Mayor',
      notas: 'Sesión completada satisfactoriamente'
    },
    {
      id: 4,
      paciente: {
        id: 4,
        nombre: 'Luis',
        apellido: 'Fernández',
        telefono: '+591 7555-4321',
        email: 'luis.fernandez@email.com'
      },
      fecha: new Date(2025, 7, 30, 16, 0), // 30 ago 2025, 4:00 PM
      hora: '16:00',
      duracion: 60,
      tipo: 'seguimiento',
      estado: 'cancelada',
      diagnostico: 'Trastorno Obsesivo Compulsivo',
      notas: 'Sesión cancelada por el paciente',
      motivoCancelacion: 'Emergencia familiar'
    },
    {
      id: 5,
      paciente: {
        id: 5,
        nombre: 'Carmen',
        apellido: 'López',
        telefono: '+591 7555-8765',
        email: 'carmen.lopez@email.com'
      },
      fecha: new Date(2025, 8, 2, 11, 30), // 2 sept 2025, 11:30 AM
      hora: '11:30',
      duracion: 60,
      tipo: 'evaluacion',
      estado: 'programada',
      diagnostico: 'Trastorno de Pánico',
      notas: 'Evaluación de progreso después de 6 sesiones'
    },
    {
      id: 6,
      paciente: {
        id: 6,
        nombre: 'Roberto',
        apellido: 'Silva',
        telefono: '+591 7555-2468',
        email: 'roberto.silva@email.com'
      },
      fecha: new Date(2025, 8, 3, 15, 0), // 3 sept 2025, 3:00 PM
      hora: '15:00',
      duracion: 60,
      tipo: 'sesion',
      estado: 'programada',
      diagnostico: 'Trastorno Bipolar',
      notas: 'Continuar con estabilización del estado de ánimo'
    }
  ];

  // Sesiones filtradas para mostrar
  sesionesFiltradas: Sesion[] = [];

  // Sesión seleccionada para editar
  sesionEditando: Sesion | null = null;
  sesionEditandoBackup: Sesion | null = null;

  // Filtros
  filtros: FiltroSesiones = {
    estado: 'todas',
    tipo: 'todos',
    fechaInicio: '',
    fechaFin: '',
    busqueda: ''
  };

  // Modales
  mostrarModalEdicion = false;
  mostrarModalCancelacion = false;
  motivoCancelacion = '';

  // Estadísticas
  totalSesiones = 0;
  sesionesCompletadas = 0;
  sesionesProgramadas = 0;
  sesionesCanceladas = 0;

  // Estado del menú desplegable
  mostrarMenuDoctor: boolean = false;

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.aplicarFiltros();
    this.calcularEstadisticas();
  }

  // === FILTROS Y BÚSQUEDA ===

  aplicarFiltros(): void {
    this.sesionesFiltradas = this.sesiones.filter(sesion => {
      // Filtro por estado
      if (this.filtros.estado !== 'todas' && sesion.estado !== this.filtros.estado) {
        return false;
      }

      // Filtro por tipo
      if (this.filtros.tipo !== 'todos' && sesion.tipo !== this.filtros.tipo) {
        return false;
      }

      // Filtro por fecha inicio
      if (this.filtros.fechaInicio) {
        const fechaInicio = new Date(this.filtros.fechaInicio);
        if (sesion.fecha < fechaInicio) {
          return false;
        }
      }

      // Filtro por fecha fin
      if (this.filtros.fechaFin) {
        const fechaFin = new Date(this.filtros.fechaFin);
        fechaFin.setHours(23, 59, 59, 999); // Incluir todo el día
        if (sesion.fecha > fechaFin) {
          return false;
        }
      }

      // Filtro por búsqueda de texto
      if (this.filtros.busqueda.trim()) {
        const busqueda = this.filtros.busqueda.toLowerCase();
        const nombreCompleto = `${sesion.paciente.nombre} ${sesion.paciente.apellido}`.toLowerCase();
        const diagnostico = sesion.diagnostico.toLowerCase();

        if (!nombreCompleto.includes(busqueda) && !diagnostico.includes(busqueda)) {
          return false;
        }
      }

      return true;
    });

    this.ordenarSesiones();
  }

  ordenarSesiones(): void {
    this.sesionesFiltradas.sort((a, b) => {
      // Primero por estado (programadas primero)
      if (a.estado === 'programada' && b.estado !== 'programada') return -1;
      if (b.estado === 'programada' && a.estado !== 'programada') return 1;

      // Luego por fecha (más recientes primero para programadas, más antiguas para completadas)
      if (a.estado === 'programada') {
        return a.fecha.getTime() - b.fecha.getTime();
      } else {
        return b.fecha.getTime() - a.fecha.getTime();
      }
    });
  }

  limpiarFiltros(): void {
    this.filtros = {
      estado: 'todas',
      tipo: 'todos',
      fechaInicio: '',
      fechaFin: '',
      busqueda: ''
    };
    this.aplicarFiltros();
  }

  // === CÁLCULO DE ESTADÍSTICAS ===

  calcularEstadisticas(): void {
    this.totalSesiones = this.sesiones.length;
    this.sesionesCompletadas = this.sesiones.filter(s => s.estado === 'completada').length;
    this.sesionesProgramadas = this.sesiones.filter(s => s.estado === 'programada').length;
    this.sesionesCanceladas = this.sesiones.filter(s => s.estado === 'cancelada').length;
  }

  // === EDICIÓN DE SESIONES ===

  editarSesion(sesion: Sesion): void {
    this.sesionEditando = { ...sesion };
    this.sesionEditandoBackup = { ...sesion };
    this.mostrarModalEdicion = true;
  }

  guardarEdicion(): void {
    if (!this.sesionEditando) return;

    const index = this.sesiones.findIndex(s => s.id === this.sesionEditando!.id);
    if (index !== -1) {
      this.sesiones[index] = { ...this.sesionEditando };
      this.aplicarFiltros();
      this.calcularEstadisticas();
    }

    this.cerrarModalEdicion();
  }

  cancelarEdicion(): void {
    this.cerrarModalEdicion();
  }

  cerrarModalEdicion(): void {
    this.mostrarModalEdicion = false;
    this.sesionEditando = null;
    this.sesionEditandoBackup = null;
  }

  // === CANCELACIÓN DE SESIONES ===

  abrirModalCancelacion(sesion: Sesion): void {
    this.sesionEditando = sesion;
    this.motivoCancelacion = '';
    this.mostrarModalCancelacion = true;
  }

  cancelarSesion(): void {
    if (!this.sesionEditando || !this.motivoCancelacion.trim()) return;

    const index = this.sesiones.findIndex(s => s.id === this.sesionEditando!.id);
    if (index !== -1) {
      this.sesiones[index].estado = 'cancelada';
      this.sesiones[index].motivoCancelacion = this.motivoCancelacion;
    }

    this.cerrarModalCancelacion();
    this.aplicarFiltros();
    this.calcularEstadisticas();
  }

  cerrarModalCancelacion(): void {
    this.mostrarModalCancelacion = false;
    this.sesionEditando = null;
    this.motivoCancelacion = '';
  }

  // === MÉTODOS AUXILIARES ===

  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatearFechaCorta(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  formatearHora(fecha: Date): string {
    return fecha.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  obtenerClaseEstado(estado: string): string {
    switch (estado) {
      case 'programada': return 'estado-programada';
      case 'completada': return 'estado-completada';
      case 'cancelada': return 'estado-cancelada';
      case 'no_asistio': return 'estado-no-asistio';
      default: return 'estado-default';
    }
  }

  obtenerClaseTipo(tipo: string): string {
    switch (tipo) {
      case 'sesion': return 'tipo-sesion';
      case 'consulta': return 'tipo-consulta';
      case 'seguimiento': return 'tipo-seguimiento';
      case 'evaluacion': return 'tipo-evaluacion';
      default: return 'tipo-default';
    }
  }

  obtenerTextoEstado(estado: string): string {
    switch (estado) {
      case 'programada': return 'Programada';
      case 'completada': return 'Completada';
      case 'cancelada': return 'Cancelada';
      case 'no_asistio': return 'No asistió';
      default: return estado;
    }
  }

  obtenerTextoTipo(tipo: string): string {
    switch (tipo) {
      case 'sesion': return 'Sesión';
      case 'consulta': return 'Consulta';
      case 'seguimiento': return 'Seguimiento';
      case 'evaluacion': return 'Evaluación';
      default: return tipo;
    }
  }

  puedeEditarse(sesion: Sesion): boolean {
    return sesion.estado === 'programada' && sesion.fecha > new Date();
  }

  puedeCancelarse(sesion: Sesion): boolean {
    return sesion.estado === 'programada' && sesion.fecha > new Date();
  }

  // === MÉTODOS DE NAVEGACIÓN ===

  navegarAMenuPrincipal(): void {
    console.log('Navegando a Menu Principal');
    this.router.navigate(['/']);
  }

  navegarASesiones(): void {
    console.log('Ya estás en Sesiones');
    // Ya está en la pantalla de sesiones
  }

  navegarAModulos(): void {
    console.log('Navegando a Módulos');
    // this.router.navigate(['/modulos']); // Descomenta cuando esté listo
    alert('Módulos - Próximamente disponible');
  }

  navegarANotificaciones(): void {
    console.log('Navegando a Notificaciones');
    this.router.navigate(['/notificaciones']);
  }

  // === MÉTODOS DEL MENÚ DEL DOCTOR ===

  toggleMenuDoctor(): void {
    this.mostrarMenuDoctor = !this.mostrarMenuDoctor;
  }

  cerrarMenuDoctor(): void {
    this.mostrarMenuDoctor = false;
  }

  abrirConfiguracion(): void {
    this.cerrarMenuDoctor();
    console.log('Abriendo configuración del doctor');
    alert('Configuración - Próximamente disponible');
  }

  cerrarSesion(): void {
    this.cerrarMenuDoctor();
    console.log('Cerrando sesión');
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
      alert('Sesión cerrada - Redirigiendo al login...');
    }
  }

  abrirContactos(): void {
    console.log('Abriendo contactos');
    alert('Contactos - Próximamente disponible');
  }

  volverAHome(): void {
    console.log('Volviendo a Home Doctor');
    this.router.navigate(['/']);
  }

  // === VALIDACIONES PARA LA EDICIÓN ===

  validarFechaEdicion(): boolean {
    if (!this.sesionEditando) return false;

    const nuevaFecha = new Date(this.sesionEditando.fecha);
    const ahora = new Date();

    // La fecha debe ser en el futuro
    return nuevaFecha > ahora;
  }

  // === FORMATEO DE FECHAS PARA INPUTS ===

  obtenerFechaParaInput(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  obtenerHoraParaInput(fecha: Date): string {
    const hours = String(fecha.getHours()).padStart(2, '0');
    const minutes = String(fecha.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  // Actualizar fecha desde input
  actualizarFechaSesion(fechaStr: string): void {
    if (!this.sesionEditando) return;

    const [year, month, day] = fechaStr.split('-').map(Number);
    this.sesionEditando.fecha.setFullYear(year, month - 1, day);
  }

  // Actualizar hora desde input
  actualizarHoraSesion(horaStr: string): void {
    if (!this.sesionEditando) return;

    const [hours, minutes] = horaStr.split(':').map(Number);
    this.sesionEditando.fecha.setHours(hours, minutes);
    this.sesionEditando.hora = horaStr;
  }

  // TrackBy para optimizar el rendering de la lista
  trackBySesion(index: number, sesion: Sesion): number {
    return sesion.id;
  }

}
