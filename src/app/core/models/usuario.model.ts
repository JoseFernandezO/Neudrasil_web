export type TipoUsuario = 'doctor' | 'paciente';

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono: string;
  tipo: TipoUsuario;
  avatar_url?: string;
  fecha_registro: Date;
  activo: boolean;
}

export interface Doctor extends Usuario {
  tipo: 'doctor';
  especialidad: string;
  cedula_profesional: string;
  años_experiencia?: number;
}

export interface Paciente extends Usuario {
  tipo: 'paciente';
  fecha_nacimiento: Date;
  direccion?: string;
  contacto_emergencia?: string;
  telefono_emergencia?: string;
  doctor_asignado_id?: string;
  doctor_asignado?: Doctor;
}

export interface PerfilCompleto {
  usuario: Usuario;
  doctor?: Doctor;
  paciente?: Paciente;
}
