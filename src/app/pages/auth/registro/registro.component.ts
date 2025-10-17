import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TipoUsuario } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.css']
})
export class RegistroComponent {
  // Datos del formulario
  email = '';
  password = '';
  confirmPassword = '';
  nombre = '';
  apellido = '';
  telefono = '';
  tipo: TipoUsuario = 'paciente';

  // Campos específicos para doctor
  especialidad = '';
  cedulaProfesional = '';

  // Campos específicos para paciente
  fechaNacimiento = '';

  // UI
  loading = false;
  errorMessage = '';
  showPassword = false;
  showConfirmPassword = false;
  paso = 1; // 1: Tipo de usuario, 2: Datos básicos, 3: Datos específicos

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  // Seleccionar tipo de usuario
  seleccionarTipo(tipo: TipoUsuario) {
    this.tipo = tipo;
    this.paso = 2;
  }

  // Validar paso 2
  validarPaso2(): boolean {
    if (!this.email || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Complete todos los campos';
      return false;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Las contraseñas no coinciden';
      return false;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'La contraseña debe tener al menos 6 caracteres';
      return false;
    }

    if (!this.nombre || !this.apellido || !this.telefono) {
      this.errorMessage = 'Complete todos los campos';
      return false;
    }

    return true;
  }

  // Siguiente paso
  siguientePaso() {
    this.errorMessage = '';

    if (this.paso === 2 && this.validarPaso2()) {
      this.paso = 3;
    }
  }

  // Paso anterior
  pasoAnterior() {
    this.errorMessage = '';
    if (this.paso > 1) {
      this.paso--;
    }
  }

  // Enviar formulario
  async onSubmit() {
    this.errorMessage = '';

    // Validaciones específicas del paso 3
    if (this.tipo === 'doctor') {
      if (!this.especialidad || !this.cedulaProfesional) {
        this.errorMessage = 'Complete todos los campos';
        return;
      }
    } else {
      if (!this.fechaNacimiento) {
        this.errorMessage = 'Ingrese su fecha de nacimiento';
        return;
      }
    }

    this.loading = true;

    const userData = {
      nombre: this.nombre,
      apellido: this.apellido,
      telefono: this.telefono,
      tipo: this.tipo,
      ...(this.tipo === 'doctor' && {
        especialidad: this.especialidad,
        cedula_profesional: this.cedulaProfesional
      }),
      ...(this.tipo === 'paciente' && {
        fecha_nacimiento: new Date(this.fechaNacimiento)
      })
    };

    const result = await this.authService.register(
      this.email,
      this.password,
      userData
    );

    if (result.success) {
      this.router.navigate(['/login']);
    } else {
      this.errorMessage = result.error || 'Error al registrarse';
      this.loading = false;
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
}
