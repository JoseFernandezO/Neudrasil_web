import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { AlertasService } from '../../../core/services/alertas.service';
import { SupabaseService } from '../../../core/services/supabase.service';

@Component({
  selector: 'app-boton-alerta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './boton-alerta.component.html',
  styleUrls: ['./boton-alerta.component.css']
})
export class BotonAlertaComponent {
  mostrarModal = false;
  mensaje = '';
  enviando = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private authService: AuthService,
    private alertasService: AlertasService,
    private supabase: SupabaseService
  ) {}

  abrirModal() {
    this.mostrarModal = true;
    this.mensaje = '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  cerrarModal() {
    this.mostrarModal = false;
    this.mensaje = '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  async enviarAlerta() {
    if (!this.mensaje.trim()) {
      this.errorMessage = 'Por favor describe la situación';
      return;
    }

    const usuario = this.authService.getCurrentUser();
    if (!usuario) {
      this.errorMessage = 'No hay sesión activa';
      return;
    }

    this.enviando = true;
    this.errorMessage = '';

    try {
      // Obtener doctor asignado
      const { data: paciente } = await this.supabase.from('pacientes')
        .select('doctor_asignado_id')
        .eq('id', usuario.id)
        .single();

      if (!paciente?.doctor_asignado_id) {
        this.errorMessage = 'No tienes doctor asignado';
        this.enviando = false;
        return;
      }

      // Crear alerta
      const result = await this.alertasService.crearAlertaUrgente(
        usuario.id,
        paciente.doctor_asignado_id,
        this.mensaje.trim()
      );

      if (result.success) {
        this.successMessage = 'Alerta enviada. Tu doctor ha sido notificado.';
        setTimeout(() => {
          this.cerrarModal();
        }, 2000);
      } else {
        this.errorMessage = result.error || 'Error al enviar la alerta';
      }
    } catch (error) {
      console.error('Error enviando alerta:', error);
      this.errorMessage = 'Error al enviar la alerta';
    } finally {
      this.enviando = false;
    }
  }
}
