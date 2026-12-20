import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';



export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Attendre la restauration de la session si pas encore chargée
  if (auth.session() === null) {
    await new Promise(resolve => setTimeout(resolve, 150));
  }

  if (auth.isAuthenticated()) {
    return true;
  }

  router.navigate(['/admin/login']);
  return false;
};