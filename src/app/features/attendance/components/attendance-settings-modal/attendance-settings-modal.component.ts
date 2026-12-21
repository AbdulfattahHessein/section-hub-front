import { Component, effect, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, max, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { AttendanceSettings } from '../../models/attendance.models';

/**
 * The absence thresholds, edited by an administrator. The API validates again
 * (ranges and denial > warning), so this form stays a mirror of the same rules.
 */
@Component({
  selector: 'app-attendance-settings-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    DisableWhenArchivedDirective,
    DynamicValidatorMessage,
  ],
  templateUrl: './attendance-settings-modal.component.html',
})
export class AttendanceSettingsModalComponent {
  readonly settings = input.required<AttendanceSettings>();
  readonly saving = input(false);

  readonly closed = output<void>();
  readonly submitted = output<AttendanceSettings>();

  private readonly model = signal<AttendanceSettings>({
    warningAbsencePercent: 15,
    denialAbsencePercent: 25,
    riskAttendancePercent: 75,
  });

  private seeded = false;

  constructor() {
    effect(() => {
      const settings = this.settings();
      if (!settings || this.seeded) return;
      this.seeded = true;
      this.model.set({ ...settings });
    });
  }

  readonly settingsForm = form(
    this.model,
    (p) => {
      required(p.warningAbsencePercent);
      min(p.warningAbsencePercent, 1);
      max(p.warningAbsencePercent, 100);
      required(p.denialAbsencePercent);
      min(p.denialAbsencePercent, 1);
      max(p.denialAbsencePercent, 100);
      required(p.riskAttendancePercent);
      min(p.riskAttendancePercent, 1);
      max(p.riskAttendancePercent, 100);
    },
    {
      submission: {
        action: async (f) => {
          this.submitted.emit({ ...f().value() });
          return undefined;
        },
      },
    },
  );

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
