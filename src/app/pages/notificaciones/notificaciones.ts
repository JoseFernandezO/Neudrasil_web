import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  tipo: 'paciente' | 'doctor';
  especialidad?: string;
  avatar: string;
}

interface Notificacion {
  id: number;
  tipo: 'cita_cancelada' | 'cita_reprogramada' | 'mensaje_doctor' | 'recordatorio' | 'sistema';
  remitente: Usuario;
  titulo: string;
  mensaje: string;
  fechaCreacion: Date;
  leida: boolean;
  area: 'psicologia' | 'psiquiatria' | 'neurologia' | 'terapia' | 'general';
  prioridad: 'alta' | 'media' | 'baja';
  citaId?: number; // Si está relacionada con una cita específica
}

interface FiltroNotificaciones {
  busqueda: string;
  area: string;
  tipo: string;
  leida: string;
}

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notificaciones.html',
  styleUrls: ['./notificaciones.css']
})
export class Notificaciones implements OnInit {

  // Lista completa de notificaciones
  notificaciones: Notificacion[] = [
    {
      id: 1,
      tipo: 'cita_cancelada',
      remitente: {
        id: 1,
        nombre: 'María',
        apellido: 'González',
        tipo: 'paciente',
        avatar: 'https://via.placeholder.com/40x40/ff6b6b/white?text=MG'
      },
      titulo: 'Cita Cancelada',
      mensaje: 'He tenido que cancelar mi sesión del viernes por una emergencia familiar. Espero poder reagendar pronto.',
      fechaCreacion: new Date(2025, 8, 20, 14, 30),
      leida: false,
      area: 'psicologia',
      prioridad: 'media',
      citaId: 101
    },
    {
      id: 2,
      tipo: 'mensaje_doctor',
      remitente: {
        id: 2,
        nombre: 'Dr. Roberto',
        apellido: 'Silva',
        tipo: 'doctor',
        especialidad: 'Psiquiatra',
        avatar: 'https://via.placeholder.com/40x40/4ecdc4/white?text=RS'
      },
      titulo: 'Consulta sobre paciente compartido',
      mensaje: 'Hola Carlos, quería consultarte sobre el caso de Ana Martínez. ¿Has notado mejoras en su estado de ánimo después del ajuste de medicación?',
      fechaCreacion: new Date(2025, 8, 20, 10, 15),
      leida: false,
      area: 'psiquiatria',
      prioridad: 'alta'
    },
    {
      id: 3,
      tipo: 'cita_reprogramada',
      remitente: {
        id: 3,
        nombre: 'Luis',
        apellido: 'Fernández',
        tipo: 'paciente',
        avatar: 'https://via.placeholder.com/40x40/45b7d1/white?text=LF'
      },
      titulo: 'Cita Reprogramada',
      mensaje: 'He reprogramado mi sesión del martes para el jueves a las 3:00 PM. Confirma si está disponible esa hora.',
      fechaCreacion: new Date(2025, 8, 19, 16, 45),
      leida: true,
      area: 'psicologia',
      prioridad: 'baja',
      citaId: 102
    },
    {
      id: 4,
      tipo: 'mensaje_doctor',
      remitente: {
        id: 4,
        nombre: 'Dra. Patricia',
        apellido: 'Morales',
        tipo: 'doctor',
        especialidad: 'Neuróloga',
        avatar: 'https://via.placeholder.com/40x40/96ceb4/white?text=PM'
      },
      titulo: 'Derivación de paciente',
      mensaje: 'Te estoy derivando a Pedro Rodríguez para evaluación psicológica. Tiene antecedentes de ansiedad post-accidente. Adjunto su historial médico.',
      fechaCreacion: new Date(2025, 8, 19, 9, 20),
      leida: true,
      area: 'neurologia',
      prioridad: 'alta'
    },
    {
      id: 5,
      tipo: 'recordatorio',
      remitente: {
        id: 0,
        nombre: 'Sistema',
        apellido: 'MediApp',
        tipo: 'doctor',
        avatar: 'https://via.placeholder.com/40x40/6c5ce7/white?text=S'
      },
      titulo: 'Recordatorio de sesión',
      mensaje: 'Tienes una sesión programada con Carmen López mañana a las 11:30 AM. Revisa sus notas previas.',
      fechaCreacion: new Date(2025, 8, 20, 18, 0),
      leida: false,
      area: 'general',
      prioridad: 'media'
    },
    {
      id: 6,
      tipo: 'mensaje_doctor',
      remitente: {
        id: 5,
        nombre: 'Dr. Andrés',
        apellido: 'Castro',
        tipo: 'doctor',
        especialidad: 'Terapeuta',
        avatar: 'https://via.placeholder.com/40x40/fd79a8/white?text=AC'
      },
      titulo: 'Invitación a conferencia',
      mensaje: 'Hola Carlos, te invito a la conferencia sobre nuevas técnicas en terapia cognitivo-conductual el próximo sábado. ¿Te interesa participar?',
      fechaCreacion: new Date(2025, 8, 18, 12, 30),
      leida: true,
      area: 'terapia',
      prioridad: 'baja'
    },
    {
      id: 7,
      tipo: 'sistema',
      remitente: {
        id: 0,
        nombre: 'Sistema',
        apellido: 'MediApp',
        tipo: 'doctor',
        avatar: 'https://via.placeholder.com/40x40/6c5ce7/white?text=S'
      },
      titulo: 'Actualización del sistema',
      mensaje: 'Se ha realizado una actualización del sistema. Nuevas funcionalidades disponibles en el módulo de reportes.',
      fechaCreacion: new Date(2025, 8, 18, 8, 0),
      leida: true,
      area: 'general',
      prioridad: 'baja'
    }
  ];

  // Notificaciones filtradas para mostrar
  notificacionesFiltradas: Notificacion[] = [];

  // Estado del menú desplegable
  mostrarMenuDoctor: boolean = false;

  // Filtros
  filtros: FiltroNotificaciones = {
    busqueda: '',
    area: 'todas',
    tipo: 'todos',
    leida: 'todas'
  };

  // Áreas disponibles
  areas = [
    { valor: 'todas', texto: 'Todas las áreas' },
    { valor: 'psicologia', texto: 'Psicología' },
    { valor: 'psiquiatria', texto: 'Psiquiatría' },
    { valor: 'neurologia', texto: 'Neurología' },
    { valor: 'terapia', texto: 'Terapia' },
    { valor: 'general', texto: 'General' }
  ];

  // Tipos de notificación
  tiposNotificacion = [
    { valor: 'todos', texto: 'Todos los tipos' },
    { valor: 'cita_cancelada', texto: 'Citas canceladas' },
    { valor: 'cita_reprogramada', texto: 'Citas reprogramadas' },
    { valor: 'mensaje_doctor', texto: 'Mensajes de doctores' },
    { valor: 'recordatorio', texto: 'Recordatorios' },
    { valor: 'sistema', texto: 'Sistema' }
  ];

  // Estadísticas
  totalNotificaciones = 0;
  noLeidas = 0;
  mensajesDoctores = 0;
  citasCanceladas = 0;

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.aplicarFiltros();
    this.calcularEstadisticas();
  }

  // === FILTROS Y BÚSQUEDA ===

  aplicarFiltros(): void {
    this.notificacionesFiltradas = this.notificaciones.filter(notif => {
      // Filtro por área
      if (this.filtros.area !== 'todas' && notif.area !== this.filtros.area) {
        return false;
      }

      // Filtro por tipo
      if (this.filtros.tipo !== 'todos' && notif.tipo !== this.filtros.tipo) {
        return false;
      }

      // Filtro por estado de lectura
      if (this.filtros.leida !== 'todas') {
        const esLeida = this.filtros.leida === 'leidas';
        if (notif.leida !== esLeida) {
          return false;
        }
      }

      // Filtro por búsqueda de texto
      if (this.filtros.busqueda.trim()) {
        const busqueda = this.filtros.busqueda.toLowerCase();
        const nombreCompleto = `${notif.remitente.nombre} ${notif.remitente.apellido}`.toLowerCase();
        const titulo = notif.titulo.toLowerCase();
        const mensaje = notif.mensaje.toLowerCase();
        const especialidad = notif.remitente.especialidad?.toLowerCase() || '';

        if (!nombreCompleto.includes(busqueda) &&
          !titulo.includes(busqueda) &&
          !mensaje.includes(busqueda) &&
          !especialidad.includes(busqueda)) {
          return false;
        }
      }

      return true;
    });

    this.ordenarNotificaciones();
  }

  ordenarNotificaciones(): void {
    this.notificacionesFiltradas.sort((a, b) => {
      // Primero las no leídas
      if (!a.leida && b.leida) return -1;
      if (a.leida && !b.leida) return 1;

      // Luego por prioridad
      const prioridadOrder = { 'alta': 3, 'media': 2, 'baja': 1 };
      const prioridadDiff = prioridadOrder[b.prioridad] - prioridadOrder[a.prioridad];
      if (prioridadDiff !== 0) return prioridadDiff;

      // Finalmente por fecha (más recientes primero)
      return b.fechaCreacion.getTime() - a.fechaCreacion.getTime();
    });
  }

  limpiarFiltros(): void {
    this.filtros = {
      busqueda: '',
      area: 'todas',
      tipo: 'todos',
      leida: 'todas'
    };
    this.aplicarFiltros();
  }

  // === CÁLCULO DE ESTADÍSTICAS ===

  calcularEstadisticas(): void {
    this.totalNotificaciones = this.notificaciones.length;
    this.noLeidas = this.notificaciones.filter(n => !n.leida).length;
    this.mensajesDoctores = this.notificaciones.filter(n => n.tipo === 'mensaje_doctor').length;
    this.citasCanceladas = this.notificaciones.filter(n => n.tipo === 'cita_cancelada').length;
  }

  // === ACCIONES DE NOTIFICACIONES ===

  marcarComoLeida(notificacion: Notificacion): void {
    if (!notificacion.leida) {
      notificacion.leida = true;
      this.calcularEstadisticas();
    }
  }

  marcarComoNoLeida(notificacion: Notificacion): void {
    if (notificacion.leida) {
      notificacion.leida = false;
      this.calcularEstadisticas();
    }
  }

  eliminarNotificacion(notificacion: Notificacion): void {
    if (confirm('¿Estás seguro que deseas eliminar esta notificación?')) {
      const index = this.notificaciones.findIndex(n => n.id === notificacion.id);
      if (index !== -1) {
        this.notificaciones.splice(index, 1);
        this.aplicarFiltros();
        this.calcularEstadisticas();
      }
    }
  }

  marcarTodasComoLeidas(): void {
    this.notificaciones.forEach(n => n.leida = true);
    this.calcularEstadisticas();
    this.aplicarFiltros();
  }

  responderMensaje(notificacion: Notificacion): void {
    if (notificacion.tipo === 'mensaje_doctor') {
      console.log('Respondiendo mensaje a:', notificacion.remitente);
      // Aquí se abriría un modal o navegaría a una pantalla de respuesta
      alert(`Respondiendo a ${notificacion.remitente.nombre} ${notificacion.remitente.apellido}`);
    }
  }

  verDetalleCita(notificacion: Notificacion): void {
    if (notificacion.citaId) {
      console.log('Navegando a cita ID:', notificacion.citaId);
      // Aquí navegaría a los detalles de la cita
      this.router.navigate(['/sesiones']); // Por ahora navega a sesiones
    }
  }

  // === MÉTODOS AUXILIARES ===

  formatearFecha(fecha: Date): string {
    const ahora = new Date();
    const diffTiempo = ahora.getTime() - fecha.getTime();
    const diffDias = Math.floor(diffTiempo / (1000 * 60 * 60 * 24));
    const diffHoras = Math.floor(diffTiempo / (1000 * 60 * 60));
    const diffMinutos = Math.floor(diffTiempo / (1000 * 60));

    if (diffMinutos < 1) return 'Hace un momento';
    if (diffMinutos < 60) return `Hace ${diffMinutos} min`;
    if (diffHoras < 24) return `Hace ${diffHoras} h`;
    if (diffDias < 7) return `Hace ${diffDias} días`;

    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  obtenerClaseTipo(tipo: string): string {
    switch (tipo) {
      case 'cita_cancelada': return 'tipo-cancelada';
      case 'cita_reprogramada': return 'tipo-reprogramada';
      case 'mensaje_doctor': return 'tipo-mensaje';
      case 'recordatorio': return 'tipo-recordatorio';
      case 'sistema': return 'tipo-sistema';
      default: return 'tipo-default';
    }
  }

  obtenerClasePrioridad(prioridad: string): string {
    switch (prioridad) {
      case 'alta': return 'prioridad-alta';
      case 'media': return 'prioridad-media';
      case 'baja': return 'prioridad-baja';
      default: return 'prioridad-media';
    }
  }

  obtenerTextoTipo(tipo: string): string {
    switch (tipo) {
      case 'cita_cancelada': return 'Cita Cancelada';
      case 'cita_reprogramada': return 'Cita Reprogramada';
      case 'mensaje_doctor': return 'Mensaje';
      case 'recordatorio': return 'Recordatorio';
      case 'sistema': return 'Sistema';
      default: return tipo;
    }
  }

  obtenerIconoTipo(tipo: string): string {
    switch (tipo) {
      case 'cita_cancelada': return '❌';
      case 'cita_reprogramada': return '📅';
      case 'mensaje_doctor': return '💬';
      case 'recordatorio': return '⏰';
      case 'sistema': return '⚙️';
      default: return '📧';
    }
  }

  // === MÉTODOS DE NAVEGACIÓN ===

  navegarAMenuPrincipal(): void {
    this.router.navigate(['/']);
  }

  navegarASesiones(): void {
    this.router.navigate(['/sesiones']);
  }

  navegarAModulos(): void {
    alert('Módulos - Próximamente disponible');
  }

  navegarANotificaciones(): void {
    console.log('Ya estás en Notificaciones');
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
    alert('Configuración - Próximamente disponible');
  }

  cerrarSesion(): void {
    this.cerrarMenuDoctor();
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
      alert('Sesión cerrada - Redirigiendo al login...');
    }
  }

  abrirContactos(): void {
    alert('Contactos - Próximamente disponible');
  }

  // TrackBy para optimizar el rendering
  trackByNotificacion(index: number, notificacion: Notificacion): number {
    return notificacion.id;
  }

}
