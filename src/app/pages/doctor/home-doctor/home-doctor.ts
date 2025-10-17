import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {NgForOf, NgIf, TitleCasePipe} from '@angular/common';




interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
}

interface SesionAgenda {
  id: number;
  paciente: Paciente;
  tipo: 'sesion' | 'consulta';
  hora: string;
  duracion: number; // en minutos
}

interface SesionProxima {
  id: number;
  paciente: Paciente;
  diagnostico: string;
  fecha: Date;
  notas: string;
}

interface EventoCalendario {
  fecha: Date;
  tipo: 'sesion' | 'consulta' | 'seguimiento' | 'evaluacion';
  cantidad: number;
}

interface DiaCalendario {
  fecha: Date;
  esHoy: boolean;
  esMesActual: boolean;
  eventos: EventoCalendario[];
}

interface EstadisticasSemana {
  pacientes: number;
  retroalimentacion: number;
  sesiones: number;
  consultas: number;
}

interface Doctor {
  id: number;
  nombre: string;
  apellido: string;
  especialidad: string;
  avatar: string;
}

@Component({
  selector: 'app-home-doctor',
  templateUrl: 'home-doctor.html',
  standalone: true,
  imports: [
    TitleCasePipe,
    NgForOf,
    NgIf
  ],
  styleUrls: ['./home-doctor.css']
})

export class HomeDoctor implements OnInit {

  // Doctor logueado
  doctorActual: Doctor = {
    id: 1,
    nombre: 'Dr. Carlos',
    apellido: 'Mendoza',
    especialidad: 'Psicólogo Clínico',
    avatar: 'https://via.placeholder.com/50x50/4CAF50/white?text=CM'
  };

  // Estadísticas de la semana
  estadisticasSemana: EstadisticasSemana = {
    pacientes: 24,
    retroalimentacion: 18,
    sesiones: 32,
    consultas: 12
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
  agendaHoy: SesionAgenda[] = [
    {
      id: 1,
      paciente: { id: 1, nombre: 'María', apellido: 'González' },
      tipo: 'sesion',
      hora: '09:00',
      duracion: 60
    },
    {
      id: 2,
      paciente: { id: 2, nombre: 'Pedro', apellido: 'Rodríguez' },
      tipo: 'consulta',
      hora: '10:30',
      duracion: 30
    },
    {
      id: 3,
      paciente: { id: 3, nombre: 'Ana', apellido: 'Martínez' },
      tipo: 'sesion',
      hora: '14:00',
      duracion: 60
    },
    {
      id: 4,
      paciente: { id: 4, nombre: 'Luis', apellido: 'Fernández' },
      tipo: 'consulta',
      hora: '15:30',
      duracion: 45
    },
    {
      id: 5,
      paciente: { id: 5, nombre: 'Carmen', apellido: 'López' },
      tipo: 'sesion',
      hora: '17:00',
      duracion: 60
    }
  ];

  // Sesiones próximas
  sesionesProximas: SesionProxima[] = [
    {
      id: 1,
      paciente: { id: 6, nombre: 'Roberto', apellido: 'Silva' },
      diagnostico: 'Trastorno de Ansiedad Generalizada',
      fecha: new Date(2025, 8, 1), // 1 de septiembre
      notas: 'Continuar con técnicas de relajación y mindfulness'
    },
    {
      id: 2,
      paciente: { id: 7, nombre: 'Isabella', apellido: 'Morales' },
      diagnostico: 'Depresión Mayor',
      fecha: new Date(2025, 8, 2), // 2 de septiembre
      notas: 'Evaluar progreso con medicación antidepresiva'
    },
    {
      id: 3,
      paciente: { id: 8, nombre: 'Diego', apellido: 'Vargas' },
      diagnostico: 'Trastorno Obsesivo Compulsivo',
      fecha: new Date(2025, 8, 3), // 3 de septiembre
      notas: 'Revisar ejercicios de exposición y prevención de respuesta'
    },
    {
      id: 4,
      paciente: { id: 9, nombre: 'Sofía', apellido: 'Herrera' },
      diagnostico: 'Trastorno de Pánico',
      fecha: new Date(2025, 8, 4), // 4 de septiembre
      notas: 'Trabajar en técnicas de control respiratorio'
    },
    {
      id: 5,
      paciente: { id: 10, nombre: 'Andrés', apellido: 'Castro' },
      diagnostico: 'Trastorno Bipolar',
      fecha: new Date(2025, 8, 5), // 5 de septiembre
      notas: 'Monitorear estabilidad del estado de ánimo'
    }
  ];

  constructor(private router: Router) { }

  ngOnInit(): void {
    // Inicialización del componente
    this.cargarDatosIniciales();
    this.generarCalendario();
  }

  // Métodos para manejar navegación del sidebar
  navegarAMenuPrincipal(): void {
    console.log('Ya estás en Menu Principal');
    this.router.navigate(['/']);
  }

  navegarASesiones(): void {
    console.log('Navegando a Sesiones');
    this.router.navigate(['/sesiones']);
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

  // Metodo para obtener sesión por hora específica
  obtenerSesionPorHora(hora: string): SesionAgenda | null {
    return this.agendaHoy.find(sesion => sesion.hora === hora) || null;
  }

  // Metodo para formatear fecha
  formatearFecha(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Metodo para formatear fecha corta
  formatearFechaCorta(fecha: Date): string {
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  // Metodo para obtener el tipo de cita en español
  obtenerTipoCita(tipo: 'sesion' | 'consulta'): string {
    return tipo === 'sesion' ? 'Sesión' : 'Consulta';
  }

  // Metodo para cargar datos iniciales
  private cargarDatosIniciales(): void {
    // Aquí se pueden cargar datos desde servicios
    console.log('Datos iniciales cargados');
    console.log('Doctor actual:', this.doctorActual);
    console.log('Agenda de hoy:', this.agendaHoy);
    console.log('Sesiones próximas:', this.sesionesProximas);
  }

  // Metodo para manejar click en perfil doctor
  toggleMenuDoctor(): void {
    this.mostrarMenuDoctor = !this.mostrarMenuDoctor;
  }

  // Cerrar menú cuando se hace click fuera
  cerrarMenuDoctor(): void {
    this.mostrarMenuDoctor = false;
  }

  // Funcionalidades del menú del doctor
  abrirConfiguracion(): void {
    this.cerrarMenuDoctor();
    console.log('Abriendo configuración del doctor');
    // this.router.navigate(['/configuracion']); // Descomenta cuando esté listo
    alert('Configuración - Próximamente disponible');
  }

  cerrarSesion(): void {
    this.cerrarMenuDoctor();
    console.log('Cerrando sesión');
    // Lógica para cerrar sesión
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
      // this.router.navigate(['/login']); // Descomenta cuando esté listo
      alert('Sesión cerrada - Redirigiendo al login...');
    }
  }

  // Función de contactos
  abrirContactos(): void {
    console.log('Abriendo contactos');
    // this.router.navigate(['/contactos']); // Descomenta cuando esté listo
    alert('Contactos - Próximamente disponible');
  }

  // Metodo para obtener el día de la semana
  obtenerDiaSemana(): string {
    return this.fechaHoy.toLocaleDateString('es-ES', { weekday: 'long' });
  }

  // Metodo para obtener la fecha formateada para el header
  obtenerFechaHeader(): string {
    return this.fechaHoy.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  // === MÉTODOS DEL CALENDARIO ===

  // Generar calendario del mes actual
  generarCalendario(): void {
    const primerDiaMes = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth(), 1);
    const ultimoDiaMes = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + 1, 0);

    // Obtener el primer día de la semana a mostrar (puede ser del mes anterior)
    const primerDiaCalendario = new Date(primerDiaMes);
    primerDiaCalendario.setDate(primerDiaCalendario.getDate() - primerDiaMes.getDay());

    // Obtener el último día de la semana a mostrar (puede ser del mes siguiente)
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

  // Obtener eventos para una fecha específica
  obtenerEventosParaFecha(fecha: Date): EventoCalendario[] {
    const eventos: EventoCalendario[] = [];

    // Buscar en sesiones próximas
    const sesionesEnFecha = this.sesionesProximas.filter(sesion =>
      this.esMismaFecha(sesion.fecha, fecha)
    );

    if (sesionesEnFecha.length > 0) {
      eventos.push({
        fecha: new Date(fecha),
        tipo: 'sesion',
        cantidad: sesionesEnFecha.length
      });
    }

    // Buscar en agenda del día (solo para hoy)
    if (this.esMismaFecha(fecha, this.fechaHoy)) {
      const consultasHoy = this.agendaHoy.filter(cita => cita.tipo === 'consulta').length;
      const sesionesHoy = this.agendaHoy.filter(cita => cita.tipo === 'sesion').length;

      if (consultasHoy > 0) {
        eventos.push({
          fecha: new Date(fecha),
          tipo: 'consulta',
          cantidad: consultasHoy
        });
      }
    }

    // Agregar algunos eventos simulados para demostración
    if (fecha.getDate() === 15 && fecha.getMonth() === this.mesActual.getMonth()) {
      eventos.push({
        fecha: new Date(fecha),
        tipo: 'seguimiento',
        cantidad: 2
      });
    }

    if (fecha.getDate() === 20 && fecha.getMonth() === this.mesActual.getMonth()) {
      eventos.push({
        fecha: new Date(fecha),
        tipo: 'evaluacion',
        cantidad: 1
      });
    }

    return eventos;
  }

  // Verificar si dos fechas son el mismo día
  esMismaFecha(fecha1: Date, fecha2: Date): boolean {
    return fecha1.getDate() === fecha2.getDate() &&
      fecha1.getMonth() === fecha2.getMonth() &&
      fecha1.getFullYear() === fecha2.getFullYear();
  }

  // Navegar al mes anterior
  mesAnterior(): void {
    this.mesActual = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() - 1, 1);
    this.generarCalendario();
  }

  // Navegar al mes siguiente
  mesSiguiente(): void {
    this.mesActual = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + 1, 1);
    this.generarCalendario();
  }

  // Ir al mes actual
  irAHoy(): void {
    this.mesActual = new Date();
    this.generarCalendario();
  }

  // Obtener el nombre del mes y año actual
  obtenerNombreMesAnio(): string {
    return `${this.nombresMeses[this.mesActual.getMonth()]} ${this.mesActual.getFullYear()}`;
  }

  // Manejar click en día del calendario
  seleccionarDia(dia: DiaCalendario): void {
    console.log('Día seleccionado:', dia.fecha, 'Eventos:', dia.eventos);
    // Aquí puedes agregar lógica para mostrar detalles del día seleccionado
  }

  // Obtener clase CSS para el tipo de evento
  obtenerClaseEvento(tipo: string): string {
    switch (tipo) {
      case 'sesion': return 'evento-sesion';
      case 'consulta': return 'evento-consulta';
      case 'seguimiento': return 'evento-seguimiento';
      case 'evaluacion': return 'evento-evaluacion';
      default: return 'evento-default';
    }
  }
}
