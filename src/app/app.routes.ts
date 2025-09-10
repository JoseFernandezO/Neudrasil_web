import { Routes } from '@angular/router';
import {HomeDoctor} from './pages/home-doctor/home-doctor';
import {SesionesComponent} from './pages/sesiones/sesiones';



export const routes: Routes = [
  {
    path: '',
    component: HomeDoctor
  },

  {
    path : 'Sesiones' ,
    component : SesionesComponent
  },


  ]
