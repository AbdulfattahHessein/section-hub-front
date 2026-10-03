import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Offering, TermType } from '../../models/academic.models';
import { OfferingsService } from '../../services/offerings.service';
import {
  CourseOption,
  LookupService,
  PersonOption as LookupPerson,
  TermOption,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';

@Component({
  selector: 'app-offerings-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective],
  templateUrl: './offerings-list.component.html',
  styleUrl: './offerings-list.component.css',
})
export class OfferingsListComponent {
  private readonly api = inject(OfferingsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly P = AppPermissions;

  readonly items = signal<Offering[]>([]);
  readonly terms = signal<TermOption[]>([]);
  readonly courses = signal<CourseOption[]>([]);
  readonly instructors = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterYearId = signal('');
  readonly filterTermId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Offering | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly filteredTerms = computed(() => {
    const yid = this.filterYearId();
    return yid ? this.terms().filter((t) => t.academicYearId === yid) : this.terms();
  });

  readonly form = new FormGroup({
    courseId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    termId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    leadInstructorId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    yearWorkMaxScore: new FormControl<number>(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  constructor() {
    this.lookup.terms().subscribe({ next: (t) => this.terms.set(t) });
    this.lookup.courses().subscribe({ next: (c) => this.courses.set(c) });
    this.lookup.people('LeadInstructor').subscribe({ next: (i) => this.instructors.set(i) });
    effect(() => {
      const y = this.academic.yearId();
      const t = this.academic.termId();
      let changed = false;
      if (y !== this.filterYearId()) {
        this.filterYearId.set(y);
        changed = true;
      }
      if (t !== this.filterTermId()) {
        this.filterTermId.set(t);
        changed = true;
      }
      if (changed) this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        academicYearId: this.filterYearId() || undefined,
        termId: this.filterTermId() || undefined,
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

  onFilterYear(value: string): void {
    this.filterYearId.set(value);
    // Reset term if it belongs to another year.
    const termOk = this.terms().some((t) => t.id === this.filterTermId() && (!value || t.academicYearId === value));
    if (!termOk) this.filterTermId.set('');
    this.load();
  }

  onFilterTerm(value: string): void {
    this.filterTermId.set(value);
    this.load();
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall ? 'academic.fall' : t === TermType.Spring ? 'academic.spring' : 'academic.summer';
  }

  termLabel(t: TermOption): string {
    return `${t.academicYearName} — ${this.translate.instant(this.termTypeKey(t.termType))}`;
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ courseId: '', termId: '', leadInstructorId: '', yearWorkMaxScore: 20 });
    this.form.controls.courseId.enable();
    this.form.controls.termId.enable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Offering): void {
    this.editing.set(row);
    this.form.reset({
      courseId: row.courseId,
      termId: row.termId,
      leadInstructorId: row.leadInstructorId,
      yearWorkMaxScore: row.yearWorkMaxScore,
    });
    // Backend update supports instructor + score only; course/term are fixed.
    this.form.controls.courseId.disable();
    this.form.controls.termId.disable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.controls.courseId.enable();
    this.form.controls.termId.enable();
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
      ? this.api.update(this.editing()!.id, v.leadInstructorId, Number(v.yearWorkMaxScore))
      : this.api.create({
          courseId: v.courseId,
          termId: v.termId,
          leadInstructorId: v.leadInstructorId,
          yearWorkMaxScore: Number(v.yearWorkMaxScore),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.form.controls.courseId.enable();
        this.form.controls.termId.enable();
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Offering): void {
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
