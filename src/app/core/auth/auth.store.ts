import { Service, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, finalize, of, switchMap, tap } from 'rxjs';
import { AuthService, MeUser } from './auth.service';
import { AppPermission } from './permissions';

@Service()
export class AuthStore {
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);

  private readonly userSig = signal<MeUser | null>(null);
  private readonly permissionsSig = signal<string[]>([]);
  private readonly loadingSig = signal(false);
  private readonly initializedSig = signal(false);
  private readonly errorSig = signal<string | null>(null);

  readonly user = this.userSig.asReadonly();
  readonly permissions = this.permissionsSig.asReadonly();
  readonly loading = this.loadingSig.asReadonly();
  readonly initialized = this.initializedSig.asReadonly();
  readonly error = this.errorSig.asReadonly();
  readonly isLoggedIn = computed(() => this.userSig() !== null);

  has(permission: AppPermission | string) {
    return this.permissionsSig().includes(permission);
  }

  init() {
    if (this.initializedSig()) {
      return of(null);
    }

    this.loadingSig.set(true);
    this.errorSig.set(null);

    return this.api.me().pipe(
      catchError(() => of(null)),
      switchMap((user) => {
        // A login that finished while /me was in flight wins: its result is
        // newer than the session probe that started before it.
        if (this.initializedSig()) {
          return of(null);
        }

        this.userSig.set(user);

        if (!user) {
          this.permissionsSig.set([]);
          return of(null);
        }

        return this.api.myPermissions().pipe(
          tap((permissions) => {
            this.permissionsSig.set(permissions);
          }),
          catchError(() => {
            this.permissionsSig.set([]);
            return of(null);
          }),
        );
      }),
      finalize(() => {
        this.loadingSig.set(false);
        this.initializedSig.set(true);
      }),
    );
  }

  login(email: string, password: string) {
    this.loadingSig.set(true);
    this.errorSig.set(null);
    this.api
      .login(email, password)
      .pipe(
        switchMap((res) => {
          this.userSig.set({
            id: res.id,
            name: res.name,
            email: res.email,
            isActive: true,
            userType: res.userType,
            roles: res.roles,
          });
          return this.api.myPermissions().pipe(catchError(() => of([] as string[])));
        }),
        tap((permissions) => {
          this.permissionsSig.set(permissions);
          this.initializedSig.set(true);
          // A student who scanned a check-in code before signing in goes back to it: the
          // scan is the reason they logged in, and landing on the dashboard loses it.
          const pending = sessionStorage.getItem('sectionhub.checkIn');
          if (pending) {
            sessionStorage.removeItem('sectionhub.checkIn');
            this.router.navigateByUrl(pending);
            return;
          }
          this.router.navigateByUrl('/');
        }),
        catchError((err: unknown) => {
          // The server names the cases the login screen has its own sentence for. Everything
          // else keeps the generic line, so a wrong password does not turn into an Arabic
          // sentence on the English screen.
          const status = err instanceof HttpErrorResponse ? err.status : 0;
          const code =
            err instanceof HttpErrorResponse
              ? (err.error as { code?: string } | null)?.code
              : undefined;
          // A throttle or a server that is restarting is not a wrong password: saying so, and
          // in the site's words, is the difference between "try again" and "check your login".
          this.errorSig.set(
            status === 429
              ? 'common.tooManyRequests'
              : status === 503
                ? 'common.serverError'
                : code === 'User.Deleted'
                  ? 'auth.deleted'
                  : 'auth.failed',
          );
          return of(null);
        }),
        finalize(() => {
          this.loadingSig.set(false);
        }),
      )
      .subscribe();
  }

  logout() {
    this.api.logout().subscribe({
      next: () => this.clearAuth(),
      error: () => this.clearAuth(),
    });
  }

  private clearAuth(): void {
    this.userSig.set(null);
    this.permissionsSig.set([]);
    this.initializedSig.set(false);
    this.errorSig.set(null);
    this.router.navigateByUrl('/login');
  }
}
