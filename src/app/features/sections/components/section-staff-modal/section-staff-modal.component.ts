import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { lastValueFrom } from 'rxjs';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { PersonOption } from '../../../../core/lookup/lookup.service';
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
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Checkbox,
    Dialog,
    Select,
    Tag,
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

  private readonly model = signal<{ taUserId: string | null; isPrimary: boolean }>({
    taUserId: null,
    isPrimary: false,
  });

  /** Optimus' select/checkbox are bound to plain values, not to form fields. */
  protected readonly taUserId = computed(() => this.model().taUserId);
  protected readonly isPrimary = computed(() => this.model().isPrimary);

  protected readonly taOptions = computed(() =>
    this.tas().map((t) => ({ value: t.id, label: `${t.name} (${t.email})` })),
  );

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
            await lastValueFrom(this.api.assignTA(this.sectionId(), v.taUserId ?? '', v.isPrimary));
            this.assignForm().reset({ taUserId: null, isPrimary: false });
            this.refresh();
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    this.refresh(false);
  }

  protected setTaUserId(value: string | null) {
    this.model.update((m) => ({ ...m, taUserId: value }));
  }

  protected setPrimaryFlag(value: boolean) {
    this.model.update((m) => ({ ...m, isPrimary: !!value }));
  }

  removeStaff(taUserId: string) {
    this.api.removeTA(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
    });
  }

  setPrimary(taUserId: string) {
    this.api.setPrimary(this.sectionId(), taUserId).subscribe({
      next: () => this.refresh(),
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }

  private refresh(notify = true) {
    this.api.get(this.sectionId()).subscribe({
      next: (s) => {
        this.staff.set(s.staff);
        if (notify) this.changed.emit();
      },
    });
  }
}
