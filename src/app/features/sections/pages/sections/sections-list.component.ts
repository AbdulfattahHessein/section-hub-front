import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import {
  LookupService,
  OfferingOption,
  PersonOption as LookupPerson,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { TermType } from '../../../academic/models/academic.models';
import { Section } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

@Component({
  selector: 'app-sections-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './sections-list.component.html',
  styleUrl: './sections-list.component.css',
})
export class SectionsListComponent {
  private readonly api = inject(SectionsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Section[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly tas = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);
  readonly staffSaving = signal(false);
  readonly staffError = signal<string | null>(null);

  readonly form = new FormGroup({
    courseOfferingId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    sectionNumber: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(16)],
    }),
    maxCapacity: new FormControl<number>(30, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  readonly staffForm = new FormGroup({
    taUserId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    isPrimary: new FormControl<boolean>(false, { nonNullable: true }),
  });

  constructor() {
    this.lookup.people({ canTeach: true }).subscribe({ next: (t) => this.tas.set(t) });
    // Offerings dropdown follows the global term; stale selection resets.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
          }
          this.load();
        },
      });
    });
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

  sectionTerm(row: Section): string {
    if (!row.termId) return '—';
    const term =
      row.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : row.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${row.academicYearName} — ${term}`;
  }

  dayKey(d: number): string {
    return ['days.sunday', 'days.monday', 'days.tuesday', 'days.wednesday', 'days.thursday', 'days.friday', 'days.saturday'][d] ?? '';
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const termId = this.academic.termId() || undefined;
    this.api.list(this.filterOfferingId() || undefined, termId).subscribe({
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

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ courseOfferingId: this.filterOfferingId(), sectionNumber: '', maxCapacity: 30 });
    this.form.controls.courseOfferingId.enable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Section): void {
    this.editing.set(row);
    this.form.reset({
      courseOfferingId: row.courseOfferingId,
      sectionNumber: row.sectionNumber,
      maxCapacity: row.maxCapacity,
    });
    // Offering is fixed after creation.
    this.form.controls.courseOfferingId.disable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.controls.courseOfferingId.enable();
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
      ? this.api.update(this.editing()!.id, v.sectionNumber.trim(), Number(v.maxCapacity))
      : this.api.create({
          courseOfferingId: v.courseOfferingId,
          sectionNumber: v.sectionNumber.trim(),
          maxCapacity: Number(v.maxCapacity),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.form.controls.courseOfferingId.enable();
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Section): void {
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

  openStaff(row: Section): void {
    this.staffTarget.set(row);
    this.staffForm.reset({ taUserId: '', isPrimary: false });
    this.staffError.set(null);
    this.showStaffModal.set(true);
  }

  assignStaff(): void {
    const target = this.staffTarget();
    if (!target || this.staffForm.invalid || this.staffSaving()) {
      this.staffForm.markAllAsTouched();
      return;
    }
    const v = this.staffForm.getRawValue();
    this.staffSaving.set(true);
    this.staffError.set(null);
    this.api.assignTA(target.id, v.taUserId, v.isPrimary).subscribe({
      next: () => {
        this.staffSaving.set(false);
        this.staffForm.reset({ taUserId: '', isPrimary: false });
        this.refreshStaffTarget(target.id);
      },
      error: (err) => {
        this.staffError.set(this.msg(err));
        this.staffSaving.set(false);
      },
    });
  }

  removeStaff(taUserId: string): void {
    const target = this.staffTarget();
    if (!target) return;
    this.api.removeTA(target.id, taUserId).subscribe({
      next: () => this.refreshStaffTarget(target.id),
      error: (err) => this.staffError.set(this.msg(err)),
    });
  }

  setPrimary(taUserId: string): void {
    const target = this.staffTarget();
    if (!target) return;
    this.api.setPrimary(target.id, taUserId).subscribe({
      next: () => this.refreshStaffTarget(target.id),
      error: (err) => this.staffError.set(this.msg(err)),
    });
  }

  private refreshStaffTarget(id: string): void {
    this.api.get(id).subscribe({
      next: (s) => {
        this.staffTarget.set(s);
        this.load();
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



