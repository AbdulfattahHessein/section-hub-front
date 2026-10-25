import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';

/**
 * A guest is a student outside the section roster, marked present for this
 * session only. The select is bound to a plain value because Optimus' select
 * does not take `[formField]`; the save button stays disabled until one is
 * picked, which is the only validation the dialog needs.
 */
@Component({
  selector: 'app-guest-modal',

  imports: [
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    Select,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './guest-modal.component.html',
})
export class GuestModalComponent {
  readonly students = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<string>();

  protected readonly studentId = signal<string | null>(null);

  protected readonly studentOptions = computed(() =>
    this.students().map((s) => ({ value: s.id, label: `${s.name} (${s.email})` })),
  );

  protected setStudent(value: string | null) {
    this.studentId.set(value);
  }

  protected submit() {
    const id = this.studentId();
    if (!id || this.saving()) return;
    this.submitted.emit(id);
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
