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

  readonly navGroups = [
    {
      key: 'academic',
      titleKey: 'nav.groups.academic',
      perms: [AppPermissions.yearsView, AppPermissions.termsView, AppPermissions.coursesView, AppPermissions.offeringsView],
    },
    {
      key: 'teaching',
      titleKey: 'nav.groups.teaching',
      perms: [AppPermissions.sectionsView, AppPermissions.sessionsView, AppPermissions.teachingLoadView, AppPermissions.weeksView, AppPermissions.gradesView, AppPermissions.itemsView],
    },
    {
      key: 'people',
      titleKey: 'nav.groups.people',
      perms: [AppPermissions.usersView, AppPermissions.studentProfilesView, AppPermissions.rolesView],
    },
  ];

  readonly openGroups = signal<Record<string, boolean>>(this.loadGroups());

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

  groupVisible(perms: string[]): boolean {
    return perms.some((p) => this.store.has(p));
  }

  isGroupOpen(key: string): boolean {
    return this.openGroups()[key] ?? true;
  }

  toggleGroup(key: string): void {
    const next = { ...this.openGroups(), [key]: !this.isGroupOpen(key) };
    this.openGroups.set(next);
    try {
      localStorage.setItem('sectionhub.navGroups', JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  private loadGroups(): Record<string, boolean> {
    try {
      const raw = localStorage.getItem('sectionhub.navGroups');
      if (raw) return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      /* fall through to defaults */
    }
    return {};
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    this.store.logout();
    this.router.navigateByUrl('/login');
  }
}
