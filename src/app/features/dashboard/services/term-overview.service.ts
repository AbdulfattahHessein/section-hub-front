import { HttpClient } from '@angular/common/http';
import { Service, effect, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AcademicContextService } from '../../../core/academic/academic-context.service';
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
 */
@Service()
export class TermOverviewService {
  private readonly http = inject(HttpClient);
  private readonly academic = inject(AcademicContextService);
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

  private overviewStarted = false;
  private termStartedFor: string | null = null;

  constructor() {
    // The term-dependent reads start as soon as the academic context knows the term, whichever
    // of warm() and the shell's own init() got there first.
    effect(() => {
      const term = this.academic.currentTerm();
      if (term) this.loadTerm(term);
    });
  }

  /**
   * Start every read the dashboard needs, without awaiting anything. Safe to call from the route
   * guard: the calls carry the session cookie, so a logged-out visitor just gets 401s the page
   * never shows.
   */
  warm(): void {
    this.academic.init();
    if (this.overviewStarted) return;
    this.overviewStarted = true;

    this.usersApi
      .stats()
      .pipe(catchError(() => of(null)))
      .subscribe((v) => this.users.set(v));
    this.venuesApi
      .stats()
      .pipe(catchError(() => of(null)))
      .subscribe((v) => this.venues.set(v));
    this.yearsApi
      .stats()
      .pipe(catchError(() => of(null)))
      .subscribe((v) => this.years.set(v));
    this.permissionsApi
      .stats()
      .pipe(catchError(() => of(null)))
      .subscribe((v) => this.permissions.set(v));
  }

  /** Sections of the term, sessions inside the current week, students past the warning line. */
  private loadTerm(term: TermOption) {
    if (this.termStartedFor === term.id) return;
    this.termStartedFor = term.id;

    this.sections.set(null);
    this.sessionsThisWeek.set(null);
    this.flaggedStudents.set(null);
    this.teachingWeeks.set(null);
    this.lastSession.set(null);
    this.pendingApproval.set(null);

    const start = new Date(term.startDate);
    const currentWeek = Math.floor((Date.now() - start.getTime()) / 604800000) + 1;

    this.http
      .get<{ data: { items?: unknown[]; pagination?: { totalCount?: number } } }>('/api/sections', {
        params: { termId: term.id, page: 1, pageSize: 1 },
      })
      .pipe(catchError(() => of(null)))
      .subscribe((r) =>
        this.sections.set(r?.data?.pagination?.totalCount ?? r?.data?.items?.length ?? 0),
      );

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

    this.http
      .get<{ data: { students?: unknown[] } }>('/api/attendance/absence-watch/students')
      .pipe(catchError(() => of(null)))
      .subscribe((r) => this.flaggedStudents.set(r?.data?.students?.length ?? 0));

    this.http
      .get<{ data: { weekNumber: number; isTeaching: boolean }[] }>(`/api/terms/${term.id}/weeks`)
      .pipe(catchError(() => of(null)))
      .subscribe((r) =>
        this.teachingWeeks.set((r?.data ?? []).filter((w) => w.isTeaching).length),
      );

    this.http
      .get<{
        data: { pendingAttendanceCount?: number; lastSession?: LastSession | null };
      }>('/api/dashboard/staff')
      .pipe(catchError(() => of(null)))
      .subscribe((r) => {
        this.pendingApproval.set(r?.data?.pendingAttendanceCount ?? 0);
        this.lastSession.set(r?.data?.lastSession ?? null);
      });
  }
}
