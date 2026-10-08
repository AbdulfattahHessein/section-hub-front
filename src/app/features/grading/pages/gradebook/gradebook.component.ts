import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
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

@Component({
  selector: 'app-gradebook',

  imports: [
    TranslatePipe,
    ViewSwitchComponent,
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
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');

  readonly offerings = signal<OfferingOption[]>([]);
  readonly sections = signal<SectionOption[]>([]);
  readonly book = signal<Gradebook | null>(null);
  readonly loading = signal(false);
  readonly filterOfferingId = signal('');
  readonly filterSectionId = signal('');
  readonly savingCell = signal<string | null>(null);

  readonly showBonusModal = signal(false);
  readonly bonusTarget = signal<GradebookRow | null>(null);
  readonly bonusSaving = signal(false);

  readonly showTranscriptModal = signal(false);
  readonly transcriptTarget = signal<GradebookRow | null>(null);

  constructor() {
    // Offerings dropdown follows the global term; stale selection resets.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
            this.filterSectionId.set('');
            this.book.set(null);
            this.sections.set([]);
          }
        },
      });
    });
  }

  offeringLabel(o: OfferingOption) {
    return `${o.courseCode} ${o.courseTitle}`;
  }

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

  onFilterOffering(value: string) {
    this.filterOfferingId.set(value);
    this.filterSectionId.set('');
    this.load();
  }

  onFilterSection(value: string) {
    this.filterSectionId.set(value);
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
    const key = this.cellKey(itemId, row.studentId);
    this.savingCell.set(key);
    this.api.upsert(itemId, row.studentId, score).subscribe({
      next: () => {
        this.book.update((b) => {
          if (!b) return b;
          const rows = b.rows.map((r) => {
            if (r.studentId !== row.studentId) return r;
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
    if (!target || this.bonusSaving()) return;
    this.bonusSaving.set(true);
    this.api
      .grantBonus(this.filterOfferingId(), target.studentId, Number(value.points), value.reason)
      .subscribe({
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
}
