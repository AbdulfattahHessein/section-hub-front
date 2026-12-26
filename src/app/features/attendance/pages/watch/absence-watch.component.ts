import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { DOCUMENT } from '@angular/common';
import { AuthStore } from '../../../../core/auth/auth.store';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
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
  imports: [RouterLink, TranslatePipe, Skeleton],
  templateUrl: './absence-watch.component.html',
})
export class AbsenceWatchComponent {
  private readonly api = inject(AttendanceService);
  private readonly auth = inject(AuthStore);
  private readonly csv = inject(CsvExportService);
  private readonly doc = inject(DOCUMENT);

  readonly rows = signal<FlaggedStudent[] | null>(null);
  readonly failed = signal(false);
  readonly warningPercent = signal(0);
  readonly denialPercent = signal(0);

  /** An administrator's list is the whole faculty's; everyone else's is their own sections. */
  readonly facultyWide = computed(() => (this.auth.user()?.roles ?? []).includes('Admin'));

  readonly denials = computed(() => (this.rows() ?? []).filter((r) => r.level === 'denial').length);

  constructor() {
    this.api.flaggedStudents().subscribe({
      next: (res) => {
        this.rows.set(res.students);
        this.warningPercent.set(res.warningPercent);
        this.denialPercent.set(res.denialPercent);
      },
      error: () => this.rows.set([]),
    });
  }

  /**
   * The server renders these so the printed page and this list cannot disagree; the browser
   * only saves the bytes.
   */
  exportReport(format: 'pdf' | 'xlsx') {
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

  exportCsv() {
    const rows = this.rows() ?? [];
    this.csv.download(
      'absence-watch',
      ['الطالب', 'الكود', 'المقرر', 'السكشن', 'محسوب', 'الغياب', 'نسبة الغياب', 'حضور الجلسات المنعقدة', 'المستوى'],
      rows.map((r) => [
        r.name,
        r.universityCode ?? '',
        r.courseCode,
        r.sectionNumber,
        r.marked,
        `${r.absent} من ${r.teachingWeeks} أسبوع`,
        `${r.absencePercent}%`,
        `${r.rate}%`,
        r.level === 'denial' ? 'منع' : 'تحذير',
      ]),
    );
  }
}
