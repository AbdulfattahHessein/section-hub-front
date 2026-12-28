import { HttpClient } from '@angular/common/http';
import { Service, effect, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AcademicContextService } from '../../../core/academic/academic-context.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { AppPermissions } from '../../../core/auth/permissions';
import { TermOption } from '../../../core/lookup/lookup.service';
import { AcademicYearsService } from '../../academic/services/academic-years.service';
import { AcademicYearStats } from '../../academic/models/academic.models';
import { PermissionsService } from '../../roles/services/permissions.service';
import { PermissionStats } from '../../roles/models/role.models';
import { UsersService } from '../../users/services/users.service';
import { UserStats } from '../../users/models/user.models';
import { VenuesService } from '../../venues/services/venues.service';
import { VenueStats } from '../../venues/models/venue.models';

export interface LastSession {
  courseTitle?: string;
  courseCode: string;
  sectionNumber: string;
  date: string;
}

/**
 * The admin dashboard's numbers, each landed in its own signal the moment its own response
 * arrives.
 *
 * Why it is a service rather than a forkJoin inside the component: on a cold app pool the auth
 * probe (/api/auth/me) is the slowest call of the visit, and every dashboard read used to start
 * only after the route guard had awaited it, so the page sat on empty tiles for the whole probe.
 * The reads are cookie-authenticated and need no answer from /me, so the guard now starts them
 * first (`warm()`) and the page fills in while the probe is still running.
 *
 * Each value is `null` until its own request lands, so one slow endpoint can never hold back the
 * other cards.
 *
 * Every read is gated on the permission its own endpoint requires, because this service is
 * started from the route guard for whoever opens the home page. Firing them blindly sent a
 * student's home load eight requests that answered 403 (the four admin /stats endpoints,
 * /api/sections, absence-watch/students, terms/{id}/weeks and the staff dashboard). The
 * permissions arrive with /api/permissions/mine, which lands long before /me on a cold pool, so
 * an admin still gets the head start and everyone else simply does not ask.
 */
@Service()
export class TermOverviewService {
  private readonly http = inject(HttpClient);
  private readonly academic = inject(AcademicContextService);
  private readonly auth = inject(AuthStore);
  private readonly usersApi = inject(UsersService);
  private readonly venuesApi = inject(VenuesService);
  private readonly yearsApi = inject(AcademicYearsService);
  private readonly permissionsApi = inject(PermissionsService);

  /** The term on screen: its dates are known as soon as the term list lands. */
  readonly term = this.academic.currentTerm;

  readonly sections = signal<number | null>(null);
  readonly sessionsThisWeek = signal<number | null>(null);
  readonly flaggedStudents = signal<number | null>(null);
  readonly teachingWeeks = signal<number | null>(null);
  readonly lastSession = signal<LastSession | null>(null);
  readonly pendingApproval = signal<number | null>(null);

  readonly users = signal<UserStats | null>(null);
  readonly venues = signal<VenueStats | null>(null);
  readonly years = signal<AcademicYearStats | null>(null);
  readonly permissions = signal<PermissionStats | null>(null);

  /** One entry per read that has been started, so a late permission never starts it twice. */
  private readonly started = new Set<string>();

  constructor() {
    // Both the term and the permissions are needed before anything can be asked for, and they
    // arrive in either order, so one effect starts whatever has become allowed and not yet run.
    effect(() => {
      const term = this.academic.currentTerm();
      this.auth.permissions();
      this.startReads(term);
    });
  }

  /**
   * Start every read the dashboard needs, without awaiting anything. Safe to call from the route
   * guard: the calls carry the session cookie, and the permission gate keeps a role from asking
   * for what it cannot have.
   */
  warm(): void {
    this.academic.init();
    this.startReads(this.academic.currentTerm());
  }

  private has(permission: string): boolean {
    return this.auth.has(permission);
  }

  /** Run a read once, and only when the role holds the permission its endpoint checks. */
  private once(key: string, allowed: boolean, run: () => void): void {
    if (!allowed || this.started.has(key)) return;
    this.started.add(key);
    run();
  }

  private startReads(term: TermOption | null): void {
    // The term-independent counts on the admin dashboard.
    this.once('users', this.has(AppPermissions.usersView), () =>
      this.usersApi
        .stats()
        .pipe(catchError(() => of(null)))
        .subscribe((v) => this.users.set(v)),
    );
    this.once('venues', this.has(AppPermissions.venuesView), () =>
      this.venuesApi
        .stats()
        .pipe(catchError(() => of(null)))
        .subscribe((v) => this.venues.set(v)),
    );
    this.once('years', this.has(AppPermissions.yearsView), () =>
      this.yearsApi
        .stats()
        .pipe(catchError(() => of(null)))
        .subscribe((v) => this.years.set(v)),
    );
    this.once('permissions', this.has(AppPermissions.permissionsView), () =>
      this.permissionsApi
        .stats()
        .pipe(catchError(() => of(null)))
        .subscribe((v) => this.permissions.set(v)),
    );

    if (term) this.loadTerm(term);
  }

  /** Sections of the term, sessions inside the current week, students past the warning line. */
  private loadTerm(term: TermOption): void {
    const start = new Date(term.startDate);
    const currentWeek = Math.floor((Date.now() - start.getTime()) / 604800000) + 1;

    this.once('sections', this.has(AppPermissions.sectionsView), () => {
      this.sections.set(null);
      this.http
        .get<{ data: { items?: unknown[]; pagination?: { totalCount?: number } } }>(
          '/api/sections',
          { params: { termId: term.id, page: 1, pageSize: 1 } },
        )
        .pipe(catchError(() => of(null)))
        .subscribe((r) =>
          this.sections.set(r?.data?.pagination?.totalCount ?? r?.data?.items?.length ?? 0),
        );
    });

    // Sessions are the one read every role can serve (sessions:view is on all four roles).
    this.once('sessions', this.has(AppPermissions.sessionsView), () => {
      this.sessionsThisWeek.set(null);
      this.http
        .get<{ data: { termWeek?: number | null; outsideTerm?: boolean }[] }>('/api/sessions', {
          params: { termId: term.id },
        })
        .pipe(catchError(() => of(null)))
        .subscribe((r) => {
          const rows = r?.data ?? [];
          this.sessionsThisWeek.set(
            rows.filter((s) => !s.outsideTerm && s.termWeek === currentWeek).length,
          );
        });
    });

    this.once('flagged', this.has(AppPermissions.attendanceView), () => {
      this.flaggedStudents.set(null);
      this.http
        .get<{ data: { students?: unknown[] } }>('/api/attendance/absence-watch/students')
        .pipe(catchError(() => of(null)))
        .subscribe((r) => this.flaggedStudents.set(r?.data?.students?.length ?? 0));
    });

    this.once('weeks', this.has(AppPermissions.termsView), () => {
      this.teachingWeeks.set(null);
      this.http
        .get<{ data: { weekNumber: number; isTeaching: boolean }[] }>(
          `/api/terms/${term.id}/weeks`,
        )
        .pipe(catchError(() => of(null)))
        .subscribe((r) =>
          this.teachingWeeks.set((r?.data ?? []).filter((w) => w.isTeaching).length),
        );
    });

    // The staff dashboard answers to sections:view, the same as the sections list above.
    this.once('staff', this.has(AppPermissions.sectionsView), () => {
      this.pendingApproval.set(null);
      this.lastSession.set(null);
      this.http
        .get<{
          data: { pendingAttendanceCount?: number; lastSession?: LastSession | null };
        }>('/api/dashboard/staff')
        .pipe(catchError(() => of(null)))
        .subscribe((r) => {
          this.pendingApproval.set(r?.data?.pendingAttendanceCount ?? 0);
          this.lastSession.set(r?.data?.lastSession ?? null);
        });
    });
  }
}
