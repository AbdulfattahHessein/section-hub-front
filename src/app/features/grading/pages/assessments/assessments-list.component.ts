import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { TermType } from '../../../academic/models/academic.models';
import {
  LookupService,
  OfferingOption,
  WeekOption,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AssessmentCategory, AssessmentItem } from '../../models/grading.models';
import { AssessmentsService } from '../../services/assessments.service';

@Component({
  selector: 'app-assessments-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './assessments-list.component.html',
  styleUrl: './assessments-list.component.css',
})
export class AssessmentsListComponent {
  private readonly api = inject(AssessmentsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly categories = [
    AssessmentCategory.Quiz,
    AssessmentCategory.LabTask,
    AssessmentCategory.Project,
    AssessmentCategory.Oral,
  ];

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
  readonly pendingDeleteId = signal<string | null>(null);

  readonly form = new FormGroup({
    courseOfferingId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    curriculumWeekId: new FormControl<string>('', { nonNullable: true }),
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    category: new FormControl<AssessmentCategory>(AssessmentCategory.Quiz, { nonNullable: true }),
    maxScore: new FormControl<number>(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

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

  categoryKey(c: AssessmentCategory): string {
    switch (c) {
      case AssessmentCategory.Quiz: return 'grading.quiz';
      case AssessmentCategory.LabTask: return 'grading.labTask';
      case AssessmentCategory.Project: return 'grading.project';
      case AssessmentCategory.Oral: return 'grading.oral';
    }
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
    this.form.reset({
      courseOfferingId: this.filterOfferingId(),
      curriculumWeekId: '',
      title: '',
      category: AssessmentCategory.Quiz,
      maxScore: 10,
    });
    this.form.controls.courseOfferingId.disable();
    this.form.controls.category.enable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AssessmentItem): void {
    this.editing.set(row);
    this.form.reset({
      courseOfferingId: row.courseOfferingId,
      curriculumWeekId: row.curriculumWeekId ?? '',
      title: row.title,
      category: row.category,
      maxScore: row.maxScore,
    });
    // Backend update supports title + maxScore only.
    this.form.controls.courseOfferingId.disable();
    this.form.controls.category.disable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.controls.courseOfferingId.enable();
    this.form.controls.category.enable();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, v.title.trim(), Number(v.maxScore))
      : this.api.create({
          courseOfferingId: v.courseOfferingId,
          curriculumWeekId: v.curriculumWeekId || null,
          title: v.title.trim(),
          category: v.category,
          maxScore: Number(v.maxScore),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.form.controls.courseOfferingId.enable();
        this.form.controls.category.enable();
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: AssessmentItem): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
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


