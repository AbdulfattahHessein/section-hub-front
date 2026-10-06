import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, of, tap } from 'rxjs';
import { AuthService, MeUser } from './auth.service';
import { AppPermission } from './permissions';
import { UserType } from './user-type';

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

  has(permission: AppPermission | string): boolean {
    return this.permissionsSig().includes(permission);
  }

  init() {
    if (this.initializedSig()) return of(void 0);
    this.loadingSig.set(true);
    return forkJoin({
      user: this.api.me().pipe(
        catchError(() => {
          this.userSig.set(null);
          return of(null);
        }),
      ),
      permissions: this.api.myPermissions().pipe(catchError(() => of([] as string[]))),
    }).pipe(
      tap(({ user, permissions }) => {
        this.userSig.set(user);
        this.permissionsSig.set(user ? permissions : []);
      }),
      finalize(() => {
        this.loadingSig.set(false);
        this.initializedSig.set(true);
      }),
      tap(() => undefined),
    );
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
            userType: res.userType ?? UserType.None,
            roles: res.roles,
          });
          this.api.myPermissions().subscribe({
            next: (p) => this.permissionsSig.set(p),
            error: () => this.permissionsSig.set([]),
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
    this.permissionsSig.set([]);
    this.router.navigateByUrl('/login');
  }
}
