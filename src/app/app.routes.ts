import { Routes } from '@angular/router';
import {HomeDoctor} from './pages/home-doctor/home-doctor';
import {SesionesComponent} from './pages/sesiones/sesiones';
import {Notificaciones} from './pages/notificaciones/notificaciones';


export const routes: Routes = [
  {
    path: '',
    component: HomeDoctor
  },

  {
    path : 'sesiones' ,
    component : SesionesComponent
  },

  {
    path: 'notificaciones',  // ← Nueva ruta
    component: Notificaciones
  },


  {
    path : '**',
    redirectTo : ''
  },


  ]
