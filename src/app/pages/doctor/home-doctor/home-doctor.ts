import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { SesionesService } from '../../../core/services/sesiones.service';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { SesionConRelaciones } from '../../../core/models/sesion.model';
import { Doctor } from '../../../core/models/usuario.model';

interface DiaCalendario {
  fecha: Date;
  esHoy: boolean;
  esMesActual: boolean;
  eventos: EventoCalendario[];
}

interface EventoCalendario {
  fecha: Date;
  tipo: 'sesion' | 'consulta' | 'seguimiento' | 'evaluacion';
  cantidad: number;
}

@Component({
  selector: 'app-home-doctor',
  templateUrl: 'home-doctor.html',
  standalone: true,
  imports: [CommonModule, TitleCasePipe],
  styleUrls: ['./home-doctor.css']
})
export class HomeDoctor implements OnInit {
  // Doctor logueado
  doctorActual: Doctor | null = null;

  // Estadísticas de la semana
  estadisticasSemana = {
    pacientes: 0,
    retroalimentacion: 0,
    sesiones: 0,
    consultas: 0
  };

  // Fecha actual
  fechaHoy: Date = new Date();

  // Estado del menú desplegable
  mostrarMenuDoctor: boolean = false;

  // Variables para el calendario
  mesActual: Date = new Date();
  diasCalendario: DiaCalendario[] = [];
  nombresMeses: string[] = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  nombresDias: string[] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  // Horarios para la agenda (solo hoy)
  horariosDisponibles: string[] = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30', '18:00', '18:30'
  ];

  // Agenda del día actual
  agendaHoy: SesionConRelaciones[] = [];

  // Sesiones próximas
  sesionesProximas: SesionConRelaciones[] = [];

  // Loading states
  loading = true;

  constructor(
    private router: Router,
    private authService: AuthService,
    private sesionesService: SesionesService,
    private notificacionesService: NotificacionesService,
    private supabase: SupabaseService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.cargarDatosIniciales();
  }

  async cargarDatosIniciales(): Promise<void> {
    try {
      // Obtener usuario actual
      const usuario = this.authService.getCurrentUser();
      if (!usuario) {
        this.router.navigate(['/login']);
        return;
      }

      // Cargar datos del doctor
      await this.cargarDatosDoctor(usuario.id);

      // Cargar sesiones y estadísticas
      await Promise.all([
        this.cargarAgendaHoy(),
        this.cargarSesionesProximas(),
        this.cargarEstadisticas(),
        this.cargarNotificaciones()
      ]);

      // Generar calendario
      this.generarCalendario();

    } catch (error) {
      console.error('Error cargando datos iniciales:', error);
    } finally {
      this.loading = false;
    }
  }


  async cargarDatosDoctor(doctorId: string): Promise<void> {
    try {
      const { data, error } = await this.supabase.from('doctors')
        .select('id, especialidad, cedula_profesional, profiles!inner(nombre, apellido, email, telefono, avatar_url)')
        .eq('id', doctorId)
        .single();

      if (error) throw error;

      const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;

      this.doctorActual = {
        id: data.id,
        email: profile.email,
        nombre: profile.nombre,
        apellido: profile.apellido,
        telefono: profile.telefono,
        tipo: 'doctor',
        avatar_url: profile.avatar_url,
        fecha_registro: new Date(),
        activo: true,
        especialidad: data.especialidad,
        cedula_profesional: data.cedula_profesional,
        años_experiencia: 0
      };
    } catch (error) {
      console.error('Error cargando datos del doctor:', error);
    }
  }

  async cargarAgendaHoy(): Promise<void> {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      const sesiones = await this.sesionesService.getSesionesByDoctor(usuario.id);

      // Filtrar sesiones de hoy
      this.agendaHoy = sesiones.filter(sesion => {
        const fechaSesion = new Date(sesion.fecha);
        return this.esMismaFecha(fechaSesion, this.fechaHoy) && sesion.estado === 'programada';
      });
    } catch (error) {
      console.error('Error cargando agenda:', error);
    }
  }

  async cargarSesionesProximas(): Promise<void> {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      this.sesionesProximas = await this.sesionesService.getSesionesProximas(
        usuario.id,
        'doctor',
        5
      );
    } catch (error) {
      console.error('Error cargando sesiones próximas:', error);
    }
  }

  async cargarEstadisticas(): Promise<void> {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      const resumen = await this.sesionesService.getResumenSesiones(usuario.id, 'doctor');

      // Contar pacientes únicos
      const { count: pacientesCount } = await this.supabase
        .from('pacientes')
        .select('*', { count: 'exact', head: true })
        .eq('doctor_asignado_id', usuario.id);

      this.estadisticasSemana = {
        pacientes: pacientesCount || 0,
        retroalimentacion: 0, // Implementar según necesidad
        sesiones: resumen.completadas,
        consultas: resumen.programadas
      };
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  }

  async cargarNotificaciones(): Promise<void> {
    const usuario = this.authService.getCurrentUser();
    if (!usuario) return;

    try {
      await this.notificacionesService.loadNotificaciones(usuario.id);
      this.notificacionesService.initRealtimeListener(usuario.id);
    } catch (error) {
      console.error('Error cargando notificaciones:', error);
    }
  }

  // Navegación
  navegarAMenuPrincipal(): void {
    this.router.navigate(['/doctor']);
  }

  navegarASesiones(): void {
    this.router.navigate(['/doctor/sesiones']);
  }

  navegarAModulos(): void {
    alert('Módulos - Próximamente disponible');
  }

  navegarANotificaciones(): void {
    this.router.navigate(['/doctor/notificaciones']);
  }

  navegarAAlertas(): void {
    this.router.navigate(['/doctor/alertas']);
  }

  navegarAPacientes(): void {
    alert('Lista de pacientes - Próximamente disponible');
  }

  navegarAChat(): void {
    this.router.navigate(['/doctor/chat']);
  }

  // Obtener sesión por hora específica
  obtenerSesionPorHora(hora: string): SesionConRelaciones | null {
    return this.agendaHoy.find(sesion => sesion.hora === hora) || null;
  }

  // Formatear fecha
  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Formatear fecha corta
  formatearFechaCorta(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  // Obtener tipo de cita en español
  obtenerTipoCita(tipo: string): string {
    const tipos: Record<string, string> = {
      sesion: 'Sesión',
      consulta: 'Consulta',
      seguimiento: 'Seguimiento',
      evaluacion: 'Evaluación'
    };
    return tipos[tipo] || tipo;
  }

  // Menú del doctor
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
      this.authService.logout();
    }
  }

  abrirContactos(): void {
    this.navegarAPacientes();
  }

  // Obtener día de la semana
  obtenerDiaSemana(): string {
    return this.fechaHoy.toLocaleDateString('es-ES', { weekday: 'long' });
  }

  // Obtener fecha formateada para el header
  obtenerFechaHeader(): string {
    return this.fechaHoy.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  // === MÉTODOS DEL CALENDARIO ===

  generarCalendario(): void {
    const primerDiaMes = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth(), 1);
    const ultimoDiaMes = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + 1, 0);

    const primerDiaCalendario = new Date(primerDiaMes);
    primerDiaCalendario.setDate(primerDiaCalendario.getDate() - primerDiaMes.getDay());

    const ultimoDiaCalendario = new Date(ultimoDiaMes);
    const diasParaCompletar = 6 - ultimoDiaMes.getDay();
    ultimoDiaCalendario.setDate(ultimoDiaCalendario.getDate() + diasParaCompletar);

    this.diasCalendario = [];
    const fechaActual = new Date(primerDiaCalendario);

    while (fechaActual <= ultimoDiaCalendario) {
      const dia: DiaCalendario = {
        fecha: new Date(fechaActual),
        esHoy: this.esMismaFecha(fechaActual, this.fechaHoy),
        esMesActual: fechaActual.getMonth() === this.mesActual.getMonth(),
        eventos: this.obtenerEventosParaFecha(fechaActual)
      };

      this.diasCalendario.push(dia);
      fechaActual.setDate(fechaActual.getDate() + 1);
    }
  }

  obtenerEventosParaFecha(fecha: Date): EventoCalendario[] {
    const eventos: EventoCalendario[] = [];

    // Buscar en sesiones próximas
    const sesionesEnFecha = this.sesionesProximas.filter(sesion =>
      this.esMismaFecha(sesion.fecha, fecha)
    );

    if (sesionesEnFecha.length > 0) {
      // Agrupar por tipo
      const tipoCount: Record<string, number> = {};
      sesionesEnFecha.forEach(sesion => {
        tipoCount[sesion.tipo] = (tipoCount[sesion.tipo] || 0) + 1;
      });

      Object.entries(tipoCount).forEach(([tipo, cantidad]) => {
        eventos.push({
          fecha: new Date(fecha),
          tipo: tipo as 'sesion' | 'consulta' | 'seguimiento' | 'evaluacion',
          cantidad
        });
      });
    }

    // Buscar en agenda del día (solo para hoy)
    if (this.esMismaFecha(fecha, this.fechaHoy)) {
      const consultasHoy = this.agendaHoy.filter(cita => cita.tipo === 'consulta').length;

      if (consultasHoy > 0 && !eventos.some(e => e.tipo === 'consulta')) {
        eventos.push({
          fecha: new Date(fecha),
          tipo: 'consulta',
          cantidad: consultasHoy
        });
      }
    }

    return eventos;
  }

  esMismaFecha(fecha1: Date, fecha2: Date): boolean {
    return fecha1.getDate() === fecha2.getDate() &&
      fecha1.getMonth() === fecha2.getMonth() &&
      fecha1.getFullYear() === fecha2.getFullYear();
  }

  mesAnterior(): void {
    this.mesActual = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() - 1, 1);
    this.generarCalendario();
  }

  mesSiguiente(): void {
    this.mesActual = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + 1, 1);
    this.generarCalendario();
  }

  irAHoy(): void {
    this.mesActual = new Date();
    this.generarCalendario();
  }

  obtenerNombreMesAnio(): string {
    return `${this.nombresMeses[this.mesActual.getMonth()]} ${this.mesActual.getFullYear()}`;
  }

  seleccionarDia(dia: DiaCalendario): void {
    console.log('Día seleccionado:', dia.fecha, 'Eventos:', dia.eventos);
    // Navegar a sesiones con filtro de fecha
    this.router.navigate(['/doctor/sesiones']);
  }

  obtenerClaseEvento(tipo: string): string {
    const clases: Record<string, string> = {
      sesion: 'evento-sesion',
      consulta: 'evento-consulta',
      seguimiento: 'evento-seguimiento',
      evaluacion: 'evento-evaluacion'
    };
    return clases[tipo] || 'evento-default';
  }
}
