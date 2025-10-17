import { Usuario } from './usuario.model';

export type TipoNotificacion =
  | 'cita_cancelada'
  | 'cita_reprogramada'
  | 'mensaje_doctor'
  | 'recordatorio'
  | 'sistema'
  | 'alerta_urgente'
  | 'nueva_nota_progreso';

export type AreaNotificacion =
  | 'psicologia'
  | 'psiquiatria'
  | 'neurologia'
  | 'terapia'
  | 'general';

export type PrioridadNotificacion = 'alta' | 'media' | 'baja';

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  remitente_id: string;
  destinatario_id: string;
  titulo: string;
  mensaje: string;
  fecha_creacion: Date;
  leida: boolean;
  area: AreaNotificacion;
  prioridad: PrioridadNotificacion;
  sesion_id?: string;
  alerta_id?: string;
  metadata?: Record<string, any>;
}

export interface NotificacionConRemitente extends Notificacion {
  remitente: Usuario;
}
