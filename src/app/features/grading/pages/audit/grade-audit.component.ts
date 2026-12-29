import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LookupService, OfferingOption } from '../../../../core/lookup/lookup.service';
import { GradeChangeActor, GradeChangeRow } from '../../models/audit.models';
import { GradeAuditService } from '../../services/grade-audit.service';
import { GradebookService } from '../../services/gradebook.service';
import { stamp, stampText } from '../../../../shared/utils/stamp';
import { localeFor } from '../../../../shared/utils/format-locale';

/**
 * The history of grade writes: who changed which score, from what to what, and when. The rows
 * come from the persistence audit trail, so a change made through any screen shows up here.
 */
@Component({
  selector: 'app-grade-audit',
  imports: [LoadingPanelComponent, FormsModule, TranslatePipe, DatePipe, ButtonDirective, Select, Skeleton],
  templateUrl: './grade-audit.component.html',
})
export class GradeAuditComponent {
  private readonly api = inject(GradeAuditService);
  private readonly gradebook = inject(GradebookService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);

  /** Page sizes the reader can pick from; the footer says what slice is on screen. */
  readonly pageSizes = [10, 25, 50, 100];
  readonly pageSize = signal(25);

  readonly rows = signal<GradeChangeRow[]>([]);
  readonly actors = signal<GradeChangeActor[]>([]);
  readonly students = signal<{ value: string; label: string }[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  /** Set when the API refuses the read, so the page says so instead of showing an empty table. */
  readonly forbidden = signal(false);

  /** The row a revert is being written for, and the reason typed so far. */
  readonly revertTarget = signal<GradeChangeRow | null>(null);
  readonly revertReason = signal('');
  readonly reverting = signal(false);
  readonly offerings = signal<OfferingOption[]>([]);

  readonly offeringId = signal<string | null>(null);
  readonly studentId = signal<string | null>(null);
  readonly changedBy = signal<string | null>(null);
  readonly from = signal<string | null>(null);
  readonly to = signal<string | null>(null);
  /** The two date boxes as typed: dd/mm/yyyy, Arabic-Indic digits accepted. */
  readonly fromText = signal('');
  readonly toText = signal('');

  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly firstShown = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1,
  );
  readonly lastShown = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  readonly actorOptions = computed(() => [
    { value: '', label: 'الكل' },
    ...this.actors().map((a) => ({ value: a.id, label: a.name })),
  ]);

  readonly studentOptions = computed(() => [
    { value: '', label: 'كل الطلاب' },
    ...this.students(),
  ]);

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} — ${o.courseTitle}` })),
  );

  constructor() {
    this.lookup
      .offerings({ termId: this.academic.termId() ?? undefined })
      .subscribe((items) => this.offerings.set(items));

    // Reload whenever a filter or the page changes. Reading the signals inside the effect is
    // what registers them; the request itself runs untracked so its writes do not loop back.
    effect(() => {
      const filter = {
        offeringId: this.offeringId(),
        studentId: this.studentId(),
        changedBy: this.changedBy(),
        from: this.from(),
        to: this.to(),
        page: this.page(),
        pageSize: this.pageSize(),
      };
      untracked(() => this.load(filter));
    });
  }

  /** The panel's retry: run the current filters again without waiting for a signal to change. */
  protected retry(): void {
    this.load({
      offeringId: this.offeringId(),
      studentId: this.studentId(),
      changedBy: this.changedBy(),
      from: this.from(),
      to: this.to(),
      page: this.page(),
      pageSize: this.pageSize(),
    });
  }

  private load(filter: {
    offeringId: string | null;
    studentId: string | null;
    changedBy: string | null;
    from: string | null;
    to: string | null;
    page: number;
    pageSize: number;
  }) {
    this.loading.set(true);
    this.api
      .list({
        offeringId: filter.offeringId,
        studentId: filter.studentId,
        changedBy: filter.changedBy,
        from: filter.from ? new Date(filter.from).toISOString() : null,
        to: filter.to ? new Date(`${filter.to}T23:59:59`).toISOString() : null,
        page: filter.page,
        pageSize: filter.pageSize,
      })
      .subscribe({
        next: (page) => {
          this.rows.set(page.rows);
          this.total.set(page.total);
          this.actors.set(page.actors ?? []);
          this.loading.set(false);
        },
        error: (err: { status?: number }) => {
          this.forbidden.set(err?.status === 403);
          this.rows.set([]);
          this.total.set(0);
          this.loading.set(false);
        },
      });
  }

  /**
   * A row can be reverted only when it actually moved the score: an insert has nothing to go
   * back to, and a row whose before and after are equal would write the same number again.
   */
  canRevert(row: GradeChangeRow): boolean {
    return row.action !== 'Insert' && row.oldScore !== null && row.oldScore !== row.newScore;
  }

  askRevert(row: GradeChangeRow) {
    this.revertTarget.set(row);
    this.revertReason.set('');
  }

  confirmRevert() {
    const target = this.revertTarget();
    const reason = this.revertReason().trim();
    if (!target || !reason || this.reverting()) return;

    this.reverting.set(true);
    this.api.revert(target.gradeRecordId, reason).subscribe({
      next: () => {
        this.reverting.set(false);
        this.revertTarget.set(null);
        this.page.set(1);
        this.load({
          offeringId: this.offeringId(),
          studentId: this.studentId(),
          changedBy: this.changedBy(),
          from: this.from(),
          to: this.to(),
          page: 1,
          pageSize: this.pageSize(),
        });
      },
      error: () => {
        this.reverting.set(false);
        this.revertTarget.set(null);
      },
    });
  }

  setOffering(id: string | null) {
    this.page.set(1);
    this.offeringId.set(id);
    // The student list belongs to the offering, so it resets with it.
    this.studentId.set(null);
    this.students.set([]);
    if (!id) return;

    this.gradebook.get(id).subscribe({
      next: (book) =>
        this.students.set(
          (book.rows ?? []).map((s) => ({
            value: s.studentId,
            label: s.universityCode ? `${s.name} — ${s.universityCode}` : s.name,
          })),
        ),
    });
  }

  setStudent(id: string | null) {
    this.page.set(1);
    this.studentId.set(id);
  }

  setChangedBy(id: string | null) {
    this.page.set(1);
    this.changedBy.set(id);
  }

  setPageSize(size: number) {
    this.page.set(1);
    this.pageSize.set(size);
  }

  /** Typed dd/mm/yyyy, in either digit set; anything unreadable leaves the filter alone. */
  setFromText(text: string) {
    this.fromText.set(text);
    const iso = parseDayFirst(text);
    this.page.set(1);
    this.from.set(iso);
  }

  setToText(text: string) {
    this.toText.set(text);
    const iso = parseDayFirst(text);
    this.page.set(1);
    this.to.set(iso);
  }

  /** Dates read the way the rest of the app writes them: day first, Latin digits, one isolate. */
  whenLabel(at: string): string {
    return stamp(at);
  }

  /** The slice on screen, as a file a spreadsheet opens with the Arabic columns intact. */
  exportCsv() {
    const filters = {
      offeringId: this.offeringId(),
      studentId: this.studentId(),
      changedBy: this.changedBy(),
      from: this.from() ? new Date(this.from()!).toISOString() : null,
      to: this.to() ? new Date(`${this.to()}T23:59:59`).toISOString() : null,
    };

    const collected: GradeChangeRow[] = [];
    const grab = (page: number) => {
      this.api.list({ ...filters, page, pageSize: 100 }).subscribe({
        next: (res) => {
          collected.push(...res.rows);
          if (collected.length < res.total && res.rows.length > 0) {
            grab(page + 1);
            return;
          }
          saveCsv(collected);
        },
      });
    };

    grab(1);
  }

  next() {
    if (this.page() < this.pages()) this.page.set(this.page() + 1);
  }

  previous() {
    if (this.page() > 1) this.page.set(this.page() - 1);
  }

}

/** dd/mm/yyyy (Arabic-Indic digits welcome) to an ISO date, or null when it is not a date. */
function parseDayFirst(text: string): string | null {
  const latin = text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).trim();
  if (!latin) return null;
  const match = latin.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (Number.isNaN(date.getTime())) return null;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function saveCsv(rows: GradeChangeRow[]) {
  const header = ['التاريخ', 'الطالب', 'الكود', 'البند', 'قبل', 'بعد', 'بواسطة', 'السبب'];
  const cell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = [
    header.map(cell).join(','),
    ...rows.map((r) =>
      [
        stampText(r.at),
        r.studentName,
        r.universityCode ?? '',
        r.itemTitle,
        r.oldScore ?? '',
        r.newScore ?? '',
        r.changedBy,
        r.reason ?? '',
      ]
        .map(cell)
        .join(','),
    ),
  ];

  // The BOM is what makes Excel read the Arabic columns as UTF-8.
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `grade-history-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
