import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { Section } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

/**
 * Staff management for one section. Loads its own staff list,
 * owns the assign/remove/primary flow, notifies the parent to reload.
 */
@Component({
  selector: 'app-section-staff-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './section-staff-modal.component.html',
})
export class SectionStaffModalComponent implements OnInit {
  private readonly api = inject(SectionsService);
  private readonly translate = inject(TranslateService);

  readonly sectionId = input.required<string>();
  readonly sectionNumber = input.required<string>();
  readonly tas = input.required<PersonOption[]>();

  readonly closed = output<void>();
  readonly changed = output<void>();

  protected readonly staff = signal<Section['staff']>([]);
  protected readonly saving = signal(false);
  protected readonly staffError = signal<string | null>(null);

  readonly form = new FormGroup({
    taUserId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    isPrimary: new FormControl<boolean>(false, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.refresh(false);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.staffError.set(null);
    this.api.assignTA(this.sectionId(), v.taUserId, v.isPrimary).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset({ taUserId: '', isPrimary: false });
        this.refresh();
      },
      error: (err) => {
        this.staffError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  removeStaff(taUserId: string): void {
    this.api.removeTA(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
      error: (err) => this.staffError.set(this.msg(err)),
    });
  }

  setPrimary(taUserId: string): void {
    this.api.setPrimary(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
      error: (err) => this.staffError.set(this.msg(err)),
    });
  }

  private refresh(notify = true): void {
    this.api.get(this.sectionId()).subscribe({
      next: (s) => {
        this.staff.set(s.staff);
        if (notify) this.changed.emit();
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
