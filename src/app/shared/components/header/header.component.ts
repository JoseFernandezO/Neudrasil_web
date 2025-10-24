import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Usuario } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {
  @Input() usuario: Usuario | null = null;
  @Input() mostrarMenuUsuario = false;
  @Output() toggleMenu = new EventEmitter<void>();
  @Output() cerrarSesion = new EventEmitter<void>();
  @Output() abrirContactos = new EventEmitter<void>();

  onToggleMenu() {
    this.toggleMenu.emit();
  }

  onCerrarSesion() {
    this.cerrarSesion.emit();
  }

  onAbrirContactos() {
    this.abrirContactos.emit();
  }

  obtenerDiaSemana(): string {
    return new Date().toLocaleDateString('es-ES', { weekday: 'long' });
  }

  obtenerFechaHeader(): string {
    return new Date().toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  // ✅ NUEVO: Método para obtener especialidad de forma segura
  obtenerEspecialidad(): string {
    const user = this.usuario as any;
    return user?.especialidad || 'Profesional de la Salud';
  }
}
