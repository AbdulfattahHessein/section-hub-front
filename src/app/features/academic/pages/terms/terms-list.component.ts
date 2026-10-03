import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Component, effect, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Term, TermType } from '../../models/academic.models';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { TermsService } from '../../services/terms.service';

const dateRangeValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const { startDate, endDate } = group.value as { startDate?: string; endDate?: string };
  if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
    return { dateRange: true };
  }
  return null;
};

@Component({
  selector: 'app-terms-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, LocalizedDatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './terms-list.component.html',
  styleUrl: './terms-list.component.css',
})
export class TermsListComponent {
  private readonly api = inject(TermsService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly TermType = TermType;
  readonly termTypes = [TermType.Fall, TermType.Spring, TermType.Summer];

  readonly items = signal<Term[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterYearId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Term | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly form = new FormGroup(
    {
      academicYearId: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      termType: new FormControl<TermType>(TermType.Fall, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      startDate: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      endDate: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: dateRangeValidator },
  );

  constructor() {
    // Global academic year is the default filter; local override sticks
    // until the global selection changes again.
    effect(() => {
      const y = this.academic.yearId();
      if (y !== this.filterYearId()) {
        this.filterYearId.set(y);
        this.load();
      }
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.filterYearId() || undefined).subscribe({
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
    this.load();
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall ? 'academic.fall' : t === TermType.Spring ? 'academic.spring' : 'academic.summer';
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ academicYearId: this.filterYearId(), termType: TermType.Fall });
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Term): void {
    this.editing.set(row);
    this.form.reset({
      academicYearId: row.academicYearId,
      termType: row.termType,
      startDate: row.startDate.slice(0, 10),
      endDate: row.endDate.slice(0, 10),
    });
    this.form.controls.academicYearId.disable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.controls.academicYearId.enable();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dates = {
      termType: v.termType,
      startDate: new Date(v.startDate).toISOString(),
      endDate: new Date(v.endDate).toISOString(),
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, dates)
      : this.api.create({ ...dates, academicYearId: v.academicYearId });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.form.controls.academicYearId.enable();
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  setCurrent(row: Term): void {
    this.api.setCurrent(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  delete(row: Term): void {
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



