import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AlertasService } from '../../../core/services/alertas.service';
import { AlertaConRelaciones } from '../../../core/models/alerta.model';

@Component({
  selector: 'app-alertas-urgentes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './alertas-urgentes.component.html',
  styleUrls: ['./alertas-urgentes.component.css']
})
export class AlertasUrgentesComponent implements OnInit {
  alertas: AlertaConRelaciones[] = [];
  mostrarMenuDoctor = false;

  filtro = 'todas'; // todas, pendiente, atendida, cerrada

  // Modal responder
  mostrarModalResponder = false;
  alertaSeleccionada: AlertaConRelaciones | null = null;
  notasDoctor = '';

  constructor(
    private authService: AuthService,
    private alertasService: AlertasService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarAlertas();
    this.inicializarRealtimeListener();
  }

  async cargarAlertas() {
    const doctor = this.authService.getCurrentUser();
    if (!doctor) return;

    try {
      this.alertas = await this.alertasService.getAlertasByDoctor(doctor.id);
      this.aplicarFiltro();
    } catch (error) {
      console.error('Error cargando alertas:', error);
    }
  }

  inicializarRealtimeListener() {
    const doctor = this.authService.getCurrentUser();
    if (doctor) {
      this.alertasService.initRealtimeListener(doctor.id);

      this.alertasService.alertas$.subscribe(alertas => {
        this.alertas = alertas;
        this.aplicarFiltro();
      });
    }
  }

  aplicarFiltro() {
    // Implementar filtrado si es necesario
  }

  abrirModalResponder(alerta: AlertaConRelaciones) {
    this.alertaSeleccionada = alerta;
    this.notasDoctor = alerta.notas_doctor || '';
    this.mostrarModalResponder = true;
  }

  cerrarModalResponder() {
    this.mostrarModalResponder = false;
    this.alertaSeleccionada = null;
    this.notasDoctor = '';
  }

  async marcarComoAtendida() {
    if (!this.alertaSeleccionada) return;

    try {
      await this.alertasService.marcarComoAtendida(
        this.alertaSeleccionada.id,
        this.notasDoctor
      );
      await this.cargarAlertas();
      this.cerrarModalResponder();
    } catch (error) {
      console.error('Error marcando alerta como atendida:', error);
    }
  }

  async cerrarAlerta() {
    if (!this.alertaSeleccionada) return;

    if (!confirm('¿Cerrar esta alerta? Esta acción no se puede deshacer.')) return;

    try {
      await this.alertasService.cerrarAlerta(
        this.alertaSeleccionada.id,
        this.notasDoctor
      );
      await this.cargarAlertas();
      this.cerrarModalResponder();
    } catch (error) {
      console.error('Error cerrando alerta:', error);
    }
  }

  verExpediente(pacienteId: string) {
    this.router.navigate(['/doctor/expediente', pacienteId]);
  }

  formatearFecha(fecha: Date): string {
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  obtenerClaseTipo(tipo: string): string {
    return `tipo-${tipo}`;
  }

  obtenerClaseEstado(estado: string): string {
    return `estado-${estado}`;
  }

  toggleMenuDoctor() { this.mostrarMenuDoctor = !this.mostrarMenuDoctor; }
  cerrarSesion() { this.authService.logout(); }
  navegarAHome() { this.router.navigate(['/doctor']); }
}
