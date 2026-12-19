import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

/**
 * Auth guard: waits for Supabase session resolution, then allows access
 * only when a user is signed in. Otherwise redirects to /login.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Fast path when auth is already resolved.
  if (auth.ready$.value) {
    return auth.user ? true : router.createUrlTree(['/login']);
  }

  // Wait for the initial session to be loaded.
  return auth.ready$.pipe(
    filter((ready) => ready),
    take(1),
    map(() => (auth.user ? true : router.createUrlTree(['/login']))),
  );
};
