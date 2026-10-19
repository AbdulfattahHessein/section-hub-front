import {
  AccordionContent,
  AccordionGroup,
  AccordionPanel,
  AccordionTrigger,
} from '@angular/aria/accordion';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsLiveService } from '../notifications/notifications-live.service';
import { AcademicContextService } from '../academic/academic-context.service';
import { AuthStore } from '../auth/auth.store';
import { HasPermissionDirective } from '../auth/has-permission.directive';
import { AppPermissions } from '../auth/permissions';
import { LanguageService } from '../i18n/language.service';
import { SelectComponent } from '../../shared/select/select.component';
import { ThemeService } from '../theme/theme.service';
import { UserMenuComponent } from './user-menu/user-menu.component';
import { academicYearSelectOption, termSelectOption } from '../../shared/utils/academic-options';

interface NavItem {
  labelKey: string;
  route: string;
  perm: string;
  exact?: boolean;
}

interface NavGroup {
  key: string;
  titleKey: string;
  items: NavItem[];
}

@Component({
  selector: 'app-main-layout',

  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    HasPermissionDirective,
    SelectComponent,
    UserMenuComponent,
    AccordionGroup,
    AccordionPanel,
    AccordionTrigger,
    AccordionContent,
  ],
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent {
  readonly store = inject(AuthStore);
  readonly lang = inject(LanguageService);
  readonly theme = inject(ThemeService);
  readonly notifications = inject(NotificationsService);
  readonly notificationsLive = inject(NotificationsLiveService);
  readonly academic = inject(AcademicContextService);
  readonly P = AppPermissions;
  readonly sidebarOpen = signal(false);

  readonly navGroups: NavGroup[] = [
    {
      key: 'academic',
      titleKey: 'nav.groups.academic',
      items: [
        { labelKey: 'academic.years', route: '/academic/years', perm: AppPermissions.yearsView },
        { labelKey: 'academic.terms', route: '/academic/terms', perm: AppPermissions.termsView },
        {
          labelKey: 'academic.courses',
          route: '/academic/courses',
          perm: AppPermissions.coursesView,
        },
        {
          labelKey: 'academic.offerings',
          route: '/academic/offerings',
          perm: AppPermissions.offeringsView,
        },
      ],
    },
    {
      key: 'teaching',
      titleKey: 'nav.groups.teaching',
      items: [
        {
          labelKey: 'sections.title',
          route: '/sections',
          perm: AppPermissions.sectionsView,
          exact: true,
        },
        {
          labelKey: 'sections.schedule',
          route: '/sections/schedule',
          perm: AppPermissions.sessionsView,
        },
        {
          labelKey: 'timetable.title',
          route: '/sections/timetable',
          perm: AppPermissions.timetableView,
        },
        { labelKey: 'curriculum.title', route: '/curriculum', perm: AppPermissions.weeksView },
        {
          labelKey: 'grading.gradebook',
          route: '/grading',
          perm: AppPermissions.gradesView,
          exact: true,
        },
        { labelKey: 'grading.items', route: '/grading/items', perm: AppPermissions.itemsView },
      ],
    },
    {
      key: 'people',
      titleKey: 'nav.groups.people',
      items: [
        { labelKey: 'users.title', route: '/users', perm: AppPermissions.usersView },
        { labelKey: 'roles.title', route: '/roles', perm: AppPermissions.rolesView, exact: true },
        {
          labelKey: 'roles.permissionsTitle',
          route: '/roles/permissions',
          perm: AppPermissions.permissionsView,
        },
      ],
    },
  ];

  readonly openGroups = signal<Record<string, boolean>>(this.loadGroups());

  constructor() {
    this.academic.init();
    this.notifications.refreshUnread();

    // Push notifications land live over SignalR; stopped on destroy (logout).
    this.notificationsLive.start();
    inject(DestroyRef).onDestroy(() => this.notificationsLive.stop());
  }

  readonly yearOptions = computed(() => this.academic.years().map(academicYearSelectOption));

  readonly termOptions = computed(() => this.academic.yearTerms().map(termSelectOption));

  toggleSidebar() {
    this.sidebarOpen.update((v) => !v);
  }

  groupVisible(group: NavGroup) {
    return group.items.some((i) => this.store.has(i.perm));
  }

  isGroupOpen(key: string) {
    return this.openGroups()[key] ?? true;
  }

  /** Reports the group's new state; each group remembers itself in storage. */
  setGroupOpen(key: string, open: boolean) {
    const next = { ...this.openGroups(), [key]: open };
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

  closeSidebar() {
    this.sidebarOpen.set(false);
  }
}
