import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, max, min, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { AttendanceSettings } from '../../../attendance/models/attendance.models';
import { AttendanceService } from '../../../attendance/services/attendance.service';

/**
 * System-level attendance thresholds. They belong here, not on a session sheet:
 * the values are policy for the whole system, and the same numbers drive the
 * warning notifications, the student banner and the staff risk list.
 */
@Component({
  selector: 'app-attendance-settings',

  imports: [LoadingPanelComponent, 
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    InputText,
    Skeleton,
    DisableWhenArchivedDirective,
    DynamicValidatorMessage,
  ],
  templateUrl: './attendance-settings.component.html',
})
export class AttendanceSettingsComponent {
  private readonly api = inject(AttendanceService);
  private readonly toast = inject(HotToastService);
  private readonly translate = inject(TranslateService);

  readonly loading = signal(true);
  readonly saving = signal(false);

  private readonly model = signal<AttendanceSettings>({
    warningAbsencePercent: 15,
    denialAbsencePercent: 25,
    riskAttendancePercent: 75,
    checkInWindowMinutes: 20,
    checkInRotateSeconds: 30,
    checkInLateGraceMinutes: 15,
    emailNotificationsEnabled: true,
  });

  constructor() {
    this.load();
  }

  /** Also the loading panel's retry, so a slow first read can be asked for again in place. */
  protected load(): void {
    this.loading.set(true);
    this.api.getSettings().subscribe({
      next: (settings) => {
        this.model.set(settings);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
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
      required(p.checkInRotateSeconds);
      min(p.checkInRotateSeconds, 15);
      max(p.checkInRotateSeconds, 300);
      required(p.checkInLateGraceMinutes);
      min(p.checkInLateGraceMinutes, 0);
      max(p.checkInLateGraceMinutes, 120);
    },
    {
      submission: {
        action: async (f) => {
          this.save({ ...f().value() });
          return undefined;
        },
      },
    },
  );

  private save(value: AttendanceSettings) {
    if (this.saving()) return;

    this.saving.set(true);
    this.api.updateSettings(value).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(this.translate.instant('attendance.settings.saved'));
      },
      error: () => this.saving.set(false),
    });
  }
}
