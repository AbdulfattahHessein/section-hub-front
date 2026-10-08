import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { lastValueFrom } from 'rxjs';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Section } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

/**
 * Staff management for one section. Loads its own staff list,
 * owns the assign/remove/primary flow, notifies the parent to reload.
 */
@Component({
  selector: 'app-section-staff-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './section-staff-modal.component.html',
})
export class SectionStaffModalComponent implements OnInit {
  private readonly api = inject(SectionsService);

  readonly sectionId = input.required<string>();
  readonly sectionNumber = input.required<string>();
  readonly tas = input.required<PersonOption[]>();

  readonly closed = output<void>();
  readonly changed = output<void>();

  protected readonly staff = signal<Section['staff']>([]);
  protected readonly saving = signal(false);

  private readonly model = signal({ taUserId: '', isPrimary: false });

  readonly assignForm = form(
    this.model,
    (p) => {
      required(p.taUserId);
    },
    {
      submission: {
        action: async () => {
          if (this.saving()) return undefined;
          this.saving.set(true);
          try {
            const v = this.model();
            await lastValueFrom(this.api.assignTA(this.sectionId(), v.taUserId, v.isPrimary));
            this.assignForm().reset({ taUserId: '', isPrimary: false });
            this.refresh();
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    this.refresh(false);
  }

  removeStaff(taUserId: string): void {
    this.api.removeTA(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
    });
  }

  setPrimary(taUserId: string): void {
    this.api.setPrimary(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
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
}
