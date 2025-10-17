import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export const authInterceptor: HttpInterceptorFn = async (req, next) => {
  const supabase = inject(SupabaseService);

  // Obtener token de sesión
  const session = await supabase.getSession();

  if (session?.access_token) {
    // Clonar request y agregar token
    const clonedReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${session.access_token}`
      }
    });

    return next(clonedReq);
  }

  return next(req);
};
