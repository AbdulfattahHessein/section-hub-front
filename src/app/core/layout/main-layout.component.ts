import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../auth/auth.store';
import { HasPermissionDirective } from '../auth/has-permission.directive';
import { LanguageService } from '../i18n/language.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../academic/academic-context.service';
import { TermOption } from '../lookup/lookup.service';
import { ThemeService } from '../theme/theme.service';
import { TermType } from '../../features/academic/models/academic.models';
import { NotificationsService } from '../../features/notifications/services/notifications.service';
import { AppPermissions } from '../auth/permissions';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, HasPermissionDirective],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  readonly store = inject(AuthStore);
  readonly lang = inject(LanguageService);
  readonly theme = inject(ThemeService);
  readonly notifications = inject(NotificationsService);
  readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly P = AppPermissions;
  private readonly router = inject(Router);
  readonly sidebarOpen = signal(false);
  readonly confirmLogout = signal(false);

  constructor() {
    this.academic.init();
    this.notifications.refreshUnread();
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

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    this.store.logout();
    this.router.navigateByUrl('/login');
  }
}
