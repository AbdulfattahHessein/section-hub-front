import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';

/**
 * Enrol one student. Optimus' select is bound to a plain value (it does not take
 * `[formField]`), so the form validates a model signal the select writes into.
 */
@Component({
  selector: 'app-enroll-modal',

  imports: [
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    Select,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './enroll-modal.component.html',
})
export class EnrollModalComponent {
  readonly students = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<string>();

  private readonly model = signal<{ studentId: string | null }>({ studentId: null });

  protected readonly studentId = computed(() => this.model().studentId);

  protected readonly studentOptions = computed(() =>
    this.students().map((s) => ({ value: s.id, label: `${s.name} (${s.email})` })),
  );

  readonly enrollForm = form(
    this.model,
    (p) => {
      required(p.studentId);
    },
    {
      submission: {
        action: async () => {
          this.submitted.emit(this.model().studentId ?? '');
          return undefined;
        },
      },
    },
  );

  protected setStudent(value: string | null) {
    this.model.update((m) => ({ ...m, studentId: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
