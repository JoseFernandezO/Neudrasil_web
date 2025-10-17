import { Usuario } from './usuario.model';

export type TipoChat = 'doctor_paciente' | 'doctor_doctor';

export interface Mensaje {
  id: string;
  chat_id: string;
  remitente_id: string;
  contenido: string;
  fecha_envio: Date;
  leido: boolean;
  editado: boolean;
  fecha_edicion?: Date;
}

export interface MensajeConRemitente extends Mensaje {
  remitente: Usuario;
}

export interface Chat {
  id: string;
  tipo: TipoChat;
  participante1_id: string;
  participante2_id: string;
  ultimo_mensaje?: string;
  fecha_ultimo_mensaje?: Date;
  fecha_creacion: Date;
  activo: boolean;
}

export interface ChatConParticipantes extends Chat {
  participante1: Usuario;
  participante2: Usuario;
  mensajes_no_leidos: number;
}
