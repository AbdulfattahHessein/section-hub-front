import { Component, effect, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  CourseOption,
  PersonOption as LookupPerson,
  LookupService,
} from '../../../../core/lookup/lookup.service';
import { UserType } from '../../../../core/auth/user-type';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { OfferingCardsComponent } from '../../components/offering-cards/offering-cards.component';
import {
  OfferingFormModalComponent,
  OfferingFormValue,
} from '../../components/offering-form-modal/offering-form-modal.component';
import { OfferingScoreModalComponent } from '../../components/offering-score-modal/offering-score-modal.component';
import { OfferingTableComponent } from '../../components/offering-table/offering-table.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Offering } from '../../models/academic.models';
import { OfferingsService } from '../../services/offerings.service';

@Component({
  selector: 'app-offerings-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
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
  readonly showModal = signal(false);
  readonly editing = signal<Offering | null>(null);
  readonly saving = signal(false);

  readonly showScoreModal = signal(false);
  readonly scoreTarget = signal<Offering | null>(null);
  readonly scoreSaving = signal(false);

  constructor() {
    this.lookup.courses().subscribe({ next: (c) => this.courses.set(c) });
    this.lookup
      .people({ userType: UserType.Professor })
      .subscribe({ next: (i) => this.instructors.set(i) });
    // The list strictly follows the global year + term.
    effect(() => {
      this.academic.yearId();
      this.academic.termId();
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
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
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Offering): void {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: OfferingFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, value.leadInstructorId, Number(value.yearWorkMaxScore))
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
        this.saving.set(false);
      },
    });
  }

  delete(row: Offering): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
    });
  }

  openScore(row: Offering): void {
    this.scoreTarget.set(row);
    this.showScoreModal.set(true);
  }

  saveScore(score: number): void {
    const target = this.scoreTarget();
    if (!target || this.scoreSaving()) return;
    this.scoreSaving.set(true);
    this.api.updateScore(target.id, score).subscribe({
      next: () => {
        this.scoreSaving.set(false);
        this.showScoreModal.set(false);
        this.load();
      },
      error: (err) => {
        this.scoreSaving.set(false);
      },
    });
  }
}
