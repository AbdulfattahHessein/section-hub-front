import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Offering } from '../../models/academic.models';
import { OfferingsService } from '../../services/offerings.service';
import {
  CourseOption,
  LookupService,
  PersonOption as LookupPerson,
  TermOption,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { OfferingTableComponent } from '../../components/offering-table/offering-table.component';
import { OfferingCardsComponent } from '../../components/offering-cards/offering-cards.component';
import {
  OfferingFormModalComponent,
  OfferingFormValue,
} from '../../components/offering-form-modal/offering-form-modal.component';
import { OfferingScoreModalComponent } from '../../components/offering-score-modal/offering-score-modal.component';

@Component({
  selector: 'app-offerings-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    OfferingTableComponent,
    OfferingCardsComponent,
    OfferingFormModalComponent,
    OfferingScoreModalComponent,
  ],
  templateUrl: './offerings-list.component.html',
})
export class OfferingsListComponent {
  private readonly api = inject(OfferingsService);
  private readonly lookup = inject(LookupService);
  readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Offering[]>([]);
  readonly courses = signal<CourseOption[]>([]);
  readonly terms = this.academic.yearTerms;
  readonly instructors = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showModal = signal(false);
  readonly editing = signal<Offering | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly showScoreModal = signal(false);
  readonly scoreTarget = signal<Offering | null>(null);
  readonly scoreSaving = signal(false);
  readonly scoreError = signal<string | null>(null);

  constructor() {
    this.lookup.courses().subscribe({ next: (c) => this.courses.set(c) });
    this.lookup.people({ canLead: true }).subscribe({ next: (i) => this.instructors.set(i) });
    // The list strictly follows the global year + term.
    effect(() => {
      this.academic.yearId();
      this.academic.termId();
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        academicYearId: this.academic.yearId() || undefined,
        termId: this.academic.termId() || undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(this.msg(err));
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Offering): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: OfferingFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(
          this.editing()!.id,
          value.leadInstructorId,
          Number(value.yearWorkMaxScore),
        )
      : this.api.create({
          courseId: value.courseId,
          termId: value.termId,
          leadInstructorId: value.leadInstructorId,
          yearWorkMaxScore: Number(value.yearWorkMaxScore),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Offering): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  openScore(row: Offering): void {
    this.scoreTarget.set(row);
    this.scoreError.set(null);
    this.showScoreModal.set(true);
  }

  saveScore(score: number): void {
    const target = this.scoreTarget();
    if (!target || this.scoreSaving()) return;
    this.scoreSaving.set(true);
    this.scoreError.set(null);
    this.api.updateScore(target.id, score).subscribe({
      next: () => {
        this.scoreSaving.set(false);
        this.showScoreModal.set(false);
        this.load();
      },
      error: (err) => {
        this.scoreError.set(this.msg(err));
        this.scoreSaving.set(false);
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
