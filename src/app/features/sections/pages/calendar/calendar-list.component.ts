import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { TermType } from '../../../academic/models/academic.models';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LookupService, TermOption } from '../../../../core/lookup/lookup.service';
import { CalendarException, CalendarExceptionScope } from '../../models/section.models';
import { CalendarService } from '../../services/calendar.service';

@Component({
  selector: 'app-calendar-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, LocalizedDatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './calendar-list.component.html',
  styleUrl: './calendar-list.component.css',
})
export class CalendarListComponent {
  private readonly api = inject(CalendarService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<CalendarException[]>([]);
  readonly terms = signal<TermOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterTermId = signal('');
  readonly showModal = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly form = new FormGroup({
    termId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
    scope: new FormControl<CalendarExceptionScope>(CalendarExceptionScope.FullDay, {
      nonNullable: true,
    }),
  });

  constructor() {
    this.lookup.terms().subscribe({ next: (t) => this.terms.set(t) });
    effect(() => {
      const t = this.academic.termId();
      if (t !== this.filterTermId()) {
        this.filterTermId.set(t);
        this.load();
      }
    });
  }

  termLabel(t: TermOption): string {
    const type =
      t.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : t.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${t.academicYearName} — ${type}`;
  }

  scopeKey(s: CalendarExceptionScope): string {
    return s === CalendarExceptionScope.FullDay ? 'sections.fullDay' : 'sections.partialDay';
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.filterTermId() || undefined).subscribe({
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

  onFilterTerm(value: string): void {
    this.filterTermId.set(value);
    this.load();
  }

  openCreate(): void {
    this.form.reset({
      termId: this.filterTermId(),
      date: '',
      reason: '',
      scope: CalendarExceptionScope.FullDay,
    });
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.api.create(v.termId, v.date, v.reason.trim(), v.scope).subscribe({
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

  delete(row: CalendarException): void {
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



