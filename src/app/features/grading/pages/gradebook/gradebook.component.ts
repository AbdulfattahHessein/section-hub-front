import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import {
  BonusFormValue,
  BonusModalComponent,
} from '../../components/bonus-modal/bonus-modal.component';
import { GradebookCardsComponent } from '../../components/gradebook-cards/gradebook-cards.component';
import { GradebookFiltersComponent } from '../../components/gradebook-filters/gradebook-filters.component';
import {
  GradeCellSave,
  GradebookTableComponent,
} from '../../components/gradebook-table/gradebook-table.component';
import { TranscriptModalComponent } from '../../components/transcript-modal/transcript-modal.component';
import { Gradebook, GradebookRow } from '../../models/grading.models';
import { GradebookService } from '../../services/gradebook.service';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import {
  LastOfferingKey,
  pickOffering,
  rememberOffering,
} from '../../../../shared/utils/last-offering';

type GradebookView = 'auto' | 'table' | 'cards';

import { TermEmptyComponent } from '../../../../shared/empty/term-empty.component';
@Component({
  selector: 'app-gradebook',

  imports: [LoadingPanelComponent, 
    TermEmptyComponent,
    FormsModule,
    RouterLink,
    TranslatePipe,
    SelectButton,
    Skeleton,
    Tooltip,
    ButtonDirective,
    GradebookFiltersComponent,
    GradebookTableComponent,
    GradebookCardsComponent,
    BonusModalComponent,
    TranscriptModalComponent,
  ],
  templateUrl: './gradebook.component.html',
})
export class GradebookComponent {
  private readonly api = inject(GradebookService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  private readonly academic = inject(AcademicContextService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);
  private readonly auth = inject(AuthStore);

  /** Students read the sheet; they cannot add assessment items, so the empty state
   *  must not send them to a page their role cannot open. */
  readonly canManageItems = computed(() => this.auth.has(AppPermissions.itemsCreate));

  /** A TA can read assessment items but not create them: tell them who to ask. */
  readonly canViewItemsOnly = computed(
    () => this.auth.has(AppPermissions.itemsView) && !this.auth.has(AppPermissions.itemsCreate),
  );

  /** A student reads their own sheet: no cohort tiles, no "add items" sentence. */
  readonly isStudent = computed(() => !this.auth.has(AppPermissions.itemsView));

  readonly view = signal<GradebookView>('auto');

  readonly offerings = signal<OfferingOption[]>([]);

  /**
   * A term with nothing in it is not a course with no items: the page says the term is still
   * being set up instead of blaming the course the reader never chose.
   */
  readonly termHasNoOfferings = signal(false);
  readonly sections = signal<SectionOption[]>([]);
  readonly book = signal<Gradebook | null>(null);
  readonly reportError = signal<string | null>(null);
  readonly loading = signal(false);
  readonly filterOfferingId = signal<string | null>(null);
  readonly filterSectionId = signal<string | null>(null);
  readonly savingCell = signal<string | null>(null);

  /**
   * A grade change waits here until it has a reason: the API refuses a change without one, and
   * the history it keeps is only worth having if it says why each number moved.
   */
  readonly pendingChange = signal<{
    itemId: string;
    studentId: string;
    studentName: string;
    itemTitle: string;
    score: number;
    previous: number | null;
  } | null>(null);
  readonly reasonText = signal('');

  readonly showBonusModal = signal(false);
  readonly bonusTarget = signal<GradebookRow | null>(null);
  readonly bonusSaving = signal(false);

  readonly showTranscriptModal = signal(false);
  readonly transcriptTarget = signal<GradebookRow | null>(null);

  /** Tailwind's `sm` breakpoint, so "auto" agrees with the cards' grid. */
  private readonly isMobile = toSignal(
    this.breakpoints.observe('(max-width: 639px)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** Forced mode, or table/cards by screen size in auto. */
  readonly effectiveView = computed<'table' | 'cards'>(() => {
    const mode = this.view();
    return mode === 'auto' ? (this.isMobile() ? 'cards' : 'table') : mode;
  });

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as GradebookView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as GradebookView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  constructor() {
    // Offerings dropdown follows the global term; stale selection resets.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          this.termHasNoOfferings.set(o.length === 0);

          // An empty term has no course to open: a remembered id from another term would
          // otherwise stay selected behind a placeholder and make the page report the wrong thing.
          if (!o.length) {
            this.filterOfferingId.set('');
            this.filterSectionId.set('');
            this.book.set(null);
            this.sections.set([]);
            return;
          }

          // Open on the course this person used last (or their only course).
          // The remembered course only wins if it still has something to show: a student who once
          // opened an empty course was pinned to it on every later visit.
          const remembered = pickOffering(o, LastOfferingKey.gradebook);
          if (!this.filterOfferingId() && remembered) {
            this.openRememberedIfItHasItems(remembered, o);
            return;
          }

          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
            this.filterSectionId.set('');
            this.book.set(null);
            this.sections.set([]);
          }

          // Nothing remembered (a new browser, or a student with six courses): open on the
          // first course that actually has assessment items, so the page lands on a sheet
          // instead of white space under the picker. The picker still works as before, and
          // its "اختر مقرر الترم أولاً" placeholder is untouched.
          if (!this.filterOfferingId() && o.length > 1) {
            this.openFirstCourseWithItems(o);
          }
        },
      });
    });
  }

  /**
   * Walk the term's courses until one returns a sheet that has items, and open that one. If
   * none has items, open the first course anyway: its empty state says the course has no
   * assessment items yet and to pick another one, which is truer than a blank page.
   */
  /**
   * Open the course this person used last, but only when it has assessment items; otherwise fall
   * through to the first course that does. A remembered empty course is a memory of nothing.
   */
  private openRememberedIfItHasItems(remembered: string, rows: OfferingOption[]) {
    this.api.get(remembered).subscribe({
      next: (book) => {
        if (book?.items?.length) {
          this.filterOfferingId.set(remembered);
          this.onFilterOffering();
        } else {
          this.openFirstCourseWithItems(rows);
        }
      },
      error: () => this.openFirstCourseWithItems(rows),
    });
  }

  private openFirstCourseWithItems(rows: OfferingOption[]) {
    const tryAt = (index: number) => {
      if (index >= rows.length) {
        this.filterOfferingId.set(rows[0].id);
        this.onFilterOffering();
        return;
      }
      this.api.get(rows[index].id).subscribe({
        next: (book) => {
          if (book?.items?.length) {
            this.filterOfferingId.set(rows[index].id);
            this.onFilterOffering();
          } else {
            tryAt(index + 1);
          }
        },
        // A course this person cannot open is simply not the one to land on.
        error: () => tryAt(index + 1),
      });
    };
    tryAt(0);
  }

  offeringLabel(o: OfferingOption) {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  /** Sheet summary computed locally from rows — updates on every saved grade. */
  readonly summary = computed(() => {
    const rows = this.book()?.rows ?? [];
    if (!rows.length) return { students: 0, average: 0, highest: 0, lowest: 0, max: 0 };
    const totals = rows.map((r) => r.cappedTotal);
    const sum = totals.reduce((a, v) => a + v, 0);
    return {
      students: rows.length,
      average: Math.round((sum / rows.length) * 10) / 10,
      highest: Math.max(...totals),
      lowest: Math.min(...totals),
      max: this.book()?.yearWorkMaxScore ?? 0,
    };
  });

  /** The student's own row in the sheet they are looking at. */
  private readonly myRow = computed(() => {
    const rows = this.book()?.rows ?? [];
    return this.isStudent() ? (rows[0] ?? null) : null;
  });

  /** What the student has earned so far, what is on offer now, and the term's whole mark. */
  readonly myStanding = computed(() => {
    const row = this.myRow();
    const book = this.book();
    const available = (book?.items ?? []).reduce((sum, i) => sum + i.maxScore, 0);
    return {
      earned: row ? row.cappedTotal : 0,
      available,
      max: book?.yearWorkMaxScore ?? 0,
      hasRow: !!row,
    };
  });

  load() {
    const oid = this.filterOfferingId();
    if (!oid) {
      this.book.set(null);
      this.sections.set([]);
      return;
    }
    this.loading.set(true);
    this.lookup.sections(oid).subscribe({ next: (s) => this.sections.set(s) });
    this.api.get(oid, this.filterSectionId() || undefined).subscribe({
      next: (b) => {
        this.book.set(b);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  onFilterOffering() {
    this.filterSectionId.set(null);
    rememberOffering(LastOfferingKey.gradebook, this.filterOfferingId());
    this.load();
  }

  onFilterSection() {
    this.load();
  }

  cellKey(itemId: string, studentId: string) {
    return `${itemId}:${studentId}`;
  }

  saveCell(save: GradeCellSave) {
    const { itemId, max, row, rawValue } = save;
    if (rawValue === '' || rawValue === null || rawValue === undefined) return;
    const score = Number(rawValue);
    if (Number.isNaN(score) || score < 0 || score > max) {
      this.load();
      return;
    }
    // Half-step grades only (1, 1.5, 2, ...).
    if (Math.round(score * 2) !== score * 2) {
      this.load();
      return;
    }
    const current = row.scores[itemId];
    if (current !== null && current !== undefined && Number(current) === score) return;
    this.pendingChange.set({
      itemId,
      studentId: row.studentId,
      studentName: row.name,
      itemTitle: this.book()?.items.find((i) => i.id === itemId)?.title ?? '',
      score,
      previous: current ?? null,
    });
    this.reasonText.set('');
    return;
  }

  /** The reason arrived: write the change the sheet was waiting on. */
  confirmReason() {
    const pending = this.pendingChange();
    const reason = this.reasonText().trim();
    if (!pending || !reason) return;

    const { itemId, studentId, score } = pending;
    this.pendingChange.set(null);

    const key = this.cellKey(itemId, studentId);
    this.savingCell.set(key);
    this.api.upsert(itemId, studentId, score, reason).subscribe({
      next: () => {
        this.book.update((b) => {
          if (!b) return b;
          const rows = b.rows.map((r) => {
            if (r.studentId !== studentId) return r;
            const scores = { ...r.scores, [itemId]: score };
            const raw =
              Object.values(scores).reduce<number>((a, v) => a + (v ?? 0), 0) + r.bonusTotal;
            return { ...r, scores, rawTotal: raw, cappedTotal: Math.min(raw, b.yearWorkMaxScore) };
          });
          return { ...b, rows };
        });
        this.savingCell.set(null);
      },
      error: (err) => {
        this.savingCell.set(null);
        this.load();
      },
    });
  }

  openBonus(row: GradebookRow) {
    this.bonusTarget.set(row);
    this.showBonusModal.set(true);
  }

  submitBonus(value: BonusFormValue) {
    const target = this.bonusTarget();
    const oid = this.filterOfferingId();
    if (!target || !oid || this.bonusSaving()) return;
    this.bonusSaving.set(true);
    this.api.grantBonus(oid, target.studentId, Number(value.points), value.reason).subscribe({
      next: () => {
        this.bonusSaving.set(false);
        this.showBonusModal.set(false);
        this.load();
      },
      error: (err) => {
        this.bonusSaving.set(false);
      },
    });
  }

  openTranscript(row: GradebookRow) {
    this.transcriptTarget.set(row);
    this.showTranscriptModal.set(true);
  }

  /** Exports the loaded sheet: a column per assessment item, then the totals. */
  /**
   * The sheet as a printable PDF or an Excel workbook, rendered by the server so the paper
   * carries the Arabic/RTL layout and the same rows the screen shows.
   */
  exportReport(format: 'pdf' | 'xlsx') {
    const oid = this.filterOfferingId();
    if (!oid) return;

    this.api.report(oid, format, this.filterSectionId()).subscribe({
      next: (res) => {
        const blob = res.body;
        if (!blob) return;
        const named = /filename="?([^";]+)"?/.exec(
          res.headers.get('content-disposition') ?? '',
        )?.[1];
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = named ?? `gradebook.${format}`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.reportError.set(this.translate.instant('grading.reportFailed')),
    });
  }

  exportCsv() {
    const book = this.book();
    if (!book) return;

    const headers = [
      this.translate.instant('users.name'),
      ...book.items.map((item) => `${item.title} (${item.maxScore})`),
      this.translate.instant('grading.bonus'),
      this.translate.instant('grading.raw'),
      `${this.translate.instant('grading.capped')} (${book.yearWorkMaxScore})`,
    ];

    this.csv.download(
      'gradebook',
      headers,
      book.rows.map((row) => [
        row.name,
        ...book.items.map((item) => row.scores[item.id] ?? ''),
        row.bonusTotal,
        row.rawTotal,
        row.cappedTotal,
      ]),
    );
  }
}
