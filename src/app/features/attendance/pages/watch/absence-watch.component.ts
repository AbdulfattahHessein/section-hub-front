import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { DOCUMENT } from '@angular/common';
import { viewChild } from '@angular/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AuthStore } from '../../../../core/auth/auth.store';
import { FlaggedStudent } from '../../models/attendance.models';
import { AttendanceService } from '../../services/attendance.service';

/**
 * The page behind the dashboard's flagged-student count.
 *
 * The API already decides the scope: an administrator sees every section, a TA sees the ones
 * they teach. The page's job is to say which of those it is, so the number on the dashboard and
 * the list here can never be read as the same thing by accident.
 */
@Component({
  selector: 'app-absence-watch',
  imports: [LoadingPanelComponent, RouterLink, TranslatePipe, Skeleton, ButtonDirective, Menu],
  templateUrl: './absence-watch.component.html',
})
export class AbsenceWatchComponent {
  private readonly api = inject(AttendanceService);
  private readonly auth = inject(AuthStore);
  private readonly doc = inject(DOCUMENT);

  readonly rows = signal<FlaggedStudent[] | null>(null);
  readonly failed = signal(false);
  readonly warningPercent = signal(0);
  readonly denialPercent = signal(0);

  /** An administrator's list is the whole faculty's; everyone else's is their own sections. */
  readonly facultyWide = computed(() => (this.auth.user()?.roles ?? []).includes('Admin'));

  /** An admin teaches nothing, so the taught-sections list starts empty; this is the way through. */
  readonly showAll = signal(false);

  viewAllSections() {
    this.showAll.set(true);
  }

  readonly denials = computed(() => (this.rows() ?? []).filter((r) => r.level === 'denial').length);

  /** Bumped by the loading panel's retry; the request effect below follows it. */
  private readonly reloadTick = signal(0);

  protected reload(): void {
    this.reloadTick.update((n) => n + 1);
  }

  constructor() {
    // The dashboard tile counts the whole faculty, so an administrator's page must open on that
    // same list rather than on the taught-sections list they can never fill. The request follows
    // the role, and follows the "show every section" button for anyone else who gets it.
    effect(() => {
      const wide = this.showAll() || this.facultyWide();
      this.reloadTick();
      this.rows.set(null);
      this.api.flaggedStudents(wide).subscribe({
        next: (res) => {
          this.rows.set(res.students);
          this.warningPercent.set(res.warningPercent);
          this.denialPercent.set(res.denialPercent);
        },
        error: () => {
          this.rows.set([]);
          this.failed.set(true);
        },
      });
    });
  }

  /**
   * The server renders these so the printed page and this list cannot disagree; the browser
   * only saves the bytes.
   */
  private readonly menu = viewChild<Menu>('menu');

  /** One تصدير button, three files, all rendered by the server so they cannot disagree. */
  readonly exportItems: MenuItem[] = [
    { label: 'PDF', command: () => this.exportReport('pdf') },
    { label: 'Excel', command: () => this.exportReport('xlsx') },
    { label: 'CSV', command: () => this.exportReport('csv') },
  ];

  openExportMenu(event: Event) {
    this.menu()?.toggle(event);
  }

  exportReport(format: 'pdf' | 'xlsx' | 'csv') {
    this.api.downloadAbsenceReport(format).subscribe({
      next: (res) => {
        const blob = res.body;
        if (!blob) return;
        const named = /filename="?([^";]+)"?/.exec(
          res.headers.get('content-disposition') ?? '',
        )?.[1];
        const url = URL.createObjectURL(blob);
        const anchor = this.doc.createElement('a');
        anchor.href = url;
        anchor.download = named ?? `absence-watch.${format}`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.failed.set(true),
    });
  }

}
