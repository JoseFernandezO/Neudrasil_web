import { Paciente, Doctor } from './usuario.model';

export type TipoAlerta = 'urgente' | 'importante' | 'informativa';
export type EstadoAlerta = 'pendiente' | 'atendida' | 'cerrada';

export interface Alerta {
  id: string;
  paciente_id: string;
  doctor_id: string;
  tipo: TipoAlerta;
  mensaje: string;
  estado: EstadoAlerta;
  fecha_creacion: Date;
  fecha_atencion?: Date;
  notas_doctor?: string;
  email_enviado: boolean;
  email_error?: string;
}

export interface AlertaConRelaciones extends Alerta {
  paciente: Paciente;
  doctor: Doctor;
}

export interface DatosEmailAlerta {
  doctor_email: string;
  doctor_nombre: string;
  paciente_nombre: string;
  paciente_telefono: string;
  tipo_alerta: TipoAlerta;
  mensaje: string;
  fecha: Date;
  ultimo_diagnostico?: string;
  link_expediente: string;
}
