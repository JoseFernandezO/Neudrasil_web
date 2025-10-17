import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { doctorGuard } from './core/guards/doctor.guard';
import { pacienteGuard } from './core/guards/paciente.guard';

// Auth
import { LoginComponent } from './pages/auth/login/login.component';
import { RegistroComponent } from './pages/auth/registro/registro.component';

// Doctor
import { HomeDoctor } from './pages/doctor/home-doctor/home-doctor';
import { SesionesComponent } from './pages/doctor/sesiones/sesiones';
import { Notificaciones } from './pages/doctor/notificaciones/notificaciones';
import { ExpedienteComponent } from './pages/doctor/expediente-paciente/expediente-paciente.component';
import { AlertasUrgentesComponent } from './pages/doctor/alertas-urgentes/alertas-urgentes.component';
import { ChatDoctorComponent } from './pages/doctor/chat-doctor/chat-doctor.component';

// Paciente
import { HomePacienteComponent } from './pages/paciente/home-paciente/home-paciente.component';
import { MisSesionesComponent } from './pages/paciente/mis-sesiones/mis-sesiones.component';
import { MiProgresoComponent } from './pages/paciente/mi-progreso/mi-progreso.component';
import { AgendarCitaComponent } from './pages/paciente/agendar-cita/agendar-cita.component';
import { MiDoctorComponent } from './pages/paciente/mi-doctor/mi-doctor.component';
import { NotificacionesPacienteComponent } from './pages/paciente/notificaciones-paciente/notificaciones-paciente.component';
import { ChatPacienteComponent } from './pages/paciente/chat-paciente/chat-paciente.component';

export const routes: Routes = [
  // Rutas públicas
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'registro',
    component: RegistroComponent
  },

  // Rutas del Doctor
  {
    path: 'doctor',
    canActivate: [authGuard, doctorGuard],
    children: [
      {
        path: '',
        component: HomeDoctor
      },
      {
        path: 'sesiones',
        component: SesionesComponent
      },
      {
        path: 'notificaciones',
        component: Notificaciones
      },
      {
        path: 'expediente/:id',
        component: ExpedienteComponent
      },
      {
        path: 'alertas',
        component: AlertasUrgentesComponent
      },
      {
        path: 'chat',
        component: ChatDoctorComponent
      }
    ]
  },

  // Rutas del Paciente
  {
    path: 'paciente',
    canActivate: [authGuard, pacienteGuard],
    children: [
      {
        path: '',
        component: HomePacienteComponent
      },
      {
        path: 'mis-sesiones',
        component: MisSesionesComponent
      },
      {
        path: 'mi-progreso',
        component: MiProgresoComponent
      },
      {
        path: 'agendar-cita',
        component: AgendarCitaComponent
      },
      {
        path: 'mi-doctor',
        component: MiDoctorComponent
      },
      {
        path: 'notificaciones',
        component: NotificacionesPacienteComponent
      },
      {
        path: 'chat',
        component: ChatPacienteComponent
      }
    ]
  },

  // Redirección por defecto
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },

  // Ruta 404
  {
    path: '**',
    redirectTo: '/login'
  }
];
