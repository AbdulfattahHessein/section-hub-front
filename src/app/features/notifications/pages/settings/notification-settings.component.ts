import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { NotificationSettings } from '../../../../core/notifications/notification.models';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';

/**
 * The switches this page owns. sendViaSms is deliberately absent: nothing delivers it, so its
 * stored value is carried through untouched. Email is shown because the channel delivers now,
 * and the address beside it is where those notices go.
 */
type PreferenceKey =
  | 'sendInSystem'
  | 'sendViaEmail'
  | 'notifySession'
  | 'notifyAttendance'
  | 'notifyCurriculum'
  | 'notifyGrades';

interface Preference {
  key: PreferenceKey;
  labelKey: string;
  hintKey: string;
}

@Component({
  selector: 'app-notification-settings',
  imports: [
    FormsModule,
    TranslatePipe,
    RouterLink,
    ButtonDirective,
    InputText,
    ToggleSwitch,
    LoadingPanelComponent,
  ],
  templateUrl: './notification-settings.component.html',
})
export class NotificationSettingsComponent {
  private readonly api = inject(NotificationsService);
  private readonly auth = inject(AuthStore);
  private readonly toast = inject(HotToastService);
  private readonly translate = inject(TranslateService);

  readonly canEdit = computed(() => this.auth.has(AppPermissions.notificationsUpdate));
  readonly loading = signal(true);
  readonly saving = signal(false);
  /** Kept whole, so a save never drops the fields this page does not show. */
  readonly settings = signal<NotificationSettings | null>(null);

  readonly categories: Preference[] = [
    {
      key: 'notifySession',
      labelKey: 'notifications.settings.session',
      hintKey: 'notifications.settings.sessionHint',
    },
    {
      key: 'notifyAttendance',
      labelKey: 'notifications.settings.attendance',
      hintKey: 'notifications.settings.attendanceHint',
    },
    {
      key: 'notifyCurriculum',
      labelKey: 'notifications.settings.curriculum',
      hintKey: 'notifications.settings.curriculumHint',
    },
    {
      key: 'notifyGrades',
      labelKey: 'notifications.settings.grades',
      hintKey: 'notifications.settings.gradesHint',
    },
  ];

  constructor() {
    this.load();
  }

  /** Also the retry target: a slow page can ask again without a full reload. */
  load() {
    this.loading.set(true);
    this.api.settings().subscribe({
      next: (settings) => {
        this.settings.set(settings);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  set(key: PreferenceKey, value: boolean) {
    this.settings.update((settings) => (settings ? { ...settings, [key]: value } : settings));
  }

  /** The mailbox notices are copied to; an empty value falls back to the login address. */
  setNotificationEmail(value: string) {
    this.settings.update((settings) =>
      settings ? { ...settings, notificationEmail: value } : settings,
    );
  }

  save() {
    const settings = this.settings();
    if (!settings || this.saving() || !this.canEdit()) return;

    this.saving.set(true);
    this.api.updateSettings(settings).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(this.translate.instant('notifications.settings.saved'));
      },
      error: () => this.saving.set(false),
    });
  }
}
