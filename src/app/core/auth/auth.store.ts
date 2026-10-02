import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, of, tap } from 'rxjs';
import { AuthService, MeUser } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);

  private readonly userSig = signal<MeUser | null>(null);
  private readonly loadingSig = signal(false);
  private readonly initializedSig = signal(false);
  private readonly errorSig = signal<string | null>(null);

  readonly user = this.userSig.asReadonly();
  readonly loading = this.loadingSig.asReadonly();
  readonly initialized = this.initializedSig.asReadonly();
  readonly error = this.errorSig.asReadonly();
  readonly isLoggedIn = computed(() => this.userSig() !== null);

  init(): void {
    if (this.initializedSig()) return;
    this.loadingSig.set(true);
    this.api
      .me()
      .pipe(
        tap((u) => this.userSig.set(u)),
        catchError(() => {
          this.userSig.set(null);
          return of(null);
        }),
        finalize(() => {
          this.loadingSig.set(false);
          this.initializedSig.set(true);
        }),
      )
      .subscribe();
  }

  login(email: string, password: string): void {
    this.loadingSig.set(true);
    this.errorSig.set(null);
    this.api
      .login(email, password)
      .pipe(
        tap((res) => {
          this.userSig.set({
            id: res.id,
            name: res.name,
            email: res.email,
            isActive: true,
            roles: res.roles,
          });
          this.router.navigateByUrl('/');
        }),
        catchError(() => {
          this.errorSig.set('auth.failed');
          return of(null);
        }),
        finalize(() => this.loadingSig.set(false)),
      )
      .subscribe();
  }

  logout(): void {
    this.api.logout().subscribe();
    this.userSig.set(null);
    this.router.navigateByUrl('/login');
  }
}
