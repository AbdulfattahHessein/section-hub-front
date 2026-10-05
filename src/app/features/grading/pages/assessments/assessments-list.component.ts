import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { TermType } from '../../../academic/models/academic.models';
import {
  LookupService,
  OfferingOption,
  WeekOption,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AssessmentItem } from '../../models/grading.models';
import { AssessmentsService } from '../../services/assessments.service';
import { ItemTableComponent } from '../../components/item-table/item-table.component';
import { ItemCardsComponent } from '../../components/item-cards/item-cards.component';
import {
  ItemFormModalComponent,
  ItemFormValue,
} from '../../components/item-form-modal/item-form-modal.component';

@Component({
  selector: 'app-assessments-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    ItemTableComponent,
    ItemCardsComponent,
    ItemFormModalComponent,
  ],
  templateUrl: './assessments-list.component.html',
})
export class AssessmentsListComponent {
  private readonly api = inject(AssessmentsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<AssessmentItem[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly weeks = signal<WeekOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<AssessmentItem | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
            this.weeks.set([]);
            this.load();
          }
        },
      });
    });
    this.load();
  }

  offeringLabel(o: OfferingOption): string {
    const term =
      o.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : o.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${o.courseCode} ${o.courseTitle} — ${o.academicYearName} (${term})`;
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const oid = this.filterOfferingId() || undefined;
    this.api.list(oid).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
    if (oid) {
      this.lookup.weeks(oid).subscribe({ next: (w) => this.weeks.set(w) });
    } else {
      this.weeks.set([]);
    }
  }

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.load();
  }

  openCreate(): void {
    if (!this.filterOfferingId()) return;
    this.editing.set(null);
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AssessmentItem): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: ItemFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, value.title, Number(value.maxScore))
      : this.api.create({
          courseOfferingId: value.courseOfferingId,
          curriculumWeekId: value.curriculumWeekId,
          title: value.title,
          category: value.category,
          maxScore: Number(value.maxScore),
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

  delete(row: AssessmentItem): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
