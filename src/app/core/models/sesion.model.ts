import { Paciente, Doctor } from './usuario.model';

export type TipoSesion = 'sesion' | 'consulta' | 'seguimiento' | 'evaluacion';
export type EstadoSesion = 'programada' | 'completada' | 'cancelada' | 'no_asistio';

export interface Sesion {
  id: string;
  doctor_id: string;
  paciente_id: string;
  fecha: Date;
  hora: string;
  duracion: number; // minutos
  tipo: TipoSesion;
  estado: EstadoSesion;
  diagnostico: string;
  notas: string;
  motivo_cancelacion?: string;
  fecha_creacion: Date;
  fecha_actualizacion: Date;
}

export interface SesionConRelaciones extends Sesion {
  paciente: Paciente;
  doctor: Doctor;
}

export interface NotaProgreso {
  id: string;
  sesion_id: string;
  doctor_id: string;
  fecha: Date;
  tipo: 'evaluacion' | 'observacion' | 'objetivo' | 'plan';
  contenido: string;
  privada: boolean; // Si es true, solo doctor puede ver
}

export interface ProgresoResumen {
  paciente_id: string;
  total_sesiones: number;
  sesiones_completadas: number;
  ultima_sesion: Date;
  proxima_sesion?: Date;
  notas_recientes: NotaProgreso[];
}
