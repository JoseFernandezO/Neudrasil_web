// src/app/core/guards/auth.guard.ts
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Esperar a que el usuario se cargue
  const usuario = authService.getCurrentUser();

  if (!usuario) {
    // Intentar cargar desde Supabase
    await authService.loadCurrentUser();
    const usuarioActualizado = authService.getCurrentUser();

    if (!usuarioActualizado) {
      router.navigate(['/login']);
      return false;
    }
  }

  return true;
};
