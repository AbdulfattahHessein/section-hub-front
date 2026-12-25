import { Component, ElementRef, computed, inject, signal, viewChildren } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AssessmentItem } from '../../models/grading.models';
import { AssessmentsService } from '../../services/assessments.service';
import { GradebookService } from '../../services/gradebook.service';
import { nextRow } from '../../utils/cell-navigation';

/** One roster row while the TA types: the raw text is kept so the input is never rewritten. */
interface EntryRow {
  studentId: string;
  name: string;
  universityCode?: string | null;
  raw: string;
  saving: boolean;
  saved: boolean;
}

/**
 * One assessment item, one student per line: the quiz entry screen. It is the
 * focused alternative to the wide gradebook matrix - type a score, press Enter,
 * land on the next student. Range and half-step rules mirror the grid; the API
 * validates again.
 */
@Component({
  selector: 'app-item-entry',

  imports: [RouterLink, TranslatePipe, ButtonDirective, InputText, Skeleton, Tag],
  templateUrl: './item-entry.component.html',
})
export class ItemEntryComponent {
  private readonly translate = inject(TranslateService);

  private readonly route = inject(ActivatedRoute);
  private readonly assessments = inject(AssessmentsService);
  private readonly gradebook = inject(GradebookService);
  readonly auth = inject(AuthStore);
  readonly P = AppPermissions;

  readonly item = signal<AssessmentItem | null>(null);
  readonly rows = signal<EntryRow[]>([]);
  readonly loading = signal(true);

  private readonly scoreInputs = viewChildren<ElementRef<HTMLInputElement>>('scoreInput');

  readonly entered = computed(() => this.rows().filter((r) => r.raw.trim() !== '').length);
  readonly total = computed(() => this.rows().length);

  constructor() {
    const id = this.route.snapshot.paramMap.get('itemId') ?? '';

    this.assessments.get(id).subscribe({
      next: (item) => {
        this.item.set(item);
        this.loadRows(item);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadRows(item: AssessmentItem) {
    this.gradebook.get(item.courseOfferingId).subscribe({
      next: (book) => {
        this.rows.set(
          book.rows.map((r) => ({
            studentId: r.studentId,
            name: r.name,
            universityCode: r.universityCode,
            raw: r.scores[item.id]?.toString() ?? '',
            saving: false,
            saved: false,
          })),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onScoreInput(index: number, raw: string) {
    this.patch(index, { raw, saved: false });
  }

  save(index: number) {
    const row = this.rows()[index];
    const item = this.item();
    if (!row || !item || row.saving || row.raw.trim() === '') return;

    const score = Number(row.raw);
    if (
      Number.isNaN(score) ||
      score < 0 ||
      score > item.maxScore ||
      Math.round(score * 2) !== score * 2
    )
      return;

    // A grade change carries a reason; without one the API refuses the write.
    const reason = window.prompt(
      this.translate.instant('grading.reason.prompt'),
      this.translate.instant('grading.reason.placeholder'),
    );
    if (!reason || !reason.trim()) return;

    this.patch(index, { saving: true });
    this.gradebook.upsert(item.id, row.studentId, score, reason.trim()).subscribe({
      next: () => this.patch(index, { saving: false, saved: true }),
      error: () => this.patch(index, { saving: false }),
    });
  }

  /** Enter saves and moves to the next student; the last one just saves. */
  onEnter(event: Event, index: number) {
    event.preventDefault();
    this.save(index);

    const next = nextRow(index, this.rows().length);
    if (next !== null) this.scoreInputs()[next]?.nativeElement.focus();
  }

  private patch(index: number, change: Partial<EntryRow>) {
    this.rows.update((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  }
}
