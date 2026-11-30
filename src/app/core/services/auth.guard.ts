import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  try {
    const user = auth.session;
    if (auth.token && (user?.role === 'administrador' || user?.role === 'agente')) return true;
  } catch {
    auth.logout();
  }
  return router.createUrlTree(['/back-office']);
};
