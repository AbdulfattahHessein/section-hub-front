import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { Badge } from '@openng/optimus-ui/badge';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { PanelMenu } from '@openng/optimus-ui/panelmenu';
import { Select } from '@openng/optimus-ui/select';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { filter, map, startWith } from 'rxjs';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsLiveService } from '../notifications/notifications-live.service';
import { AcademicContextService } from '../academic/academic-context.service';
import { AuthStore } from '../auth/auth.store';
import { AppPermissions } from '../auth/permissions';
import { UserType } from '../auth/user-type';
import { LanguageService } from '../i18n/language.service';
import { ThemeService } from '../theme/theme.service';
import { UserMenuComponent } from './user-menu/user-menu.component';
import { academicYearSelectOption, termSelectOption } from '../../shared/utils/academic-options';

interface NavLink {
  labelKey: string;
  route: string;
  perm: string;
  exact?: boolean;
}

interface NavGroup {
  titleKey: string;
  icon: string;
  items: NavLink[];
}

interface ShellOption {
  value: string;
  label: string;
}

/** Everything the shell needs; the nav itself is an Optimus panel menu. */
@Component({
  selector: 'app-main-layout',

  imports: [
    RouterOutlet,
    RouterLink,
    FormsModule,
    NgTemplateOutlet,
    TranslatePipe,
    Select,
    PanelMenu,
    Badge,
    ButtonDirective,
    Message,
    Tooltip,
    UserMenuComponent,
  ],
  templateUrl: './main-layout.component.html',
  host: {
    class: 'block',
    // Escape is the expected way out of the phone drawer.
    '(document:keydown.escape)': 'closeSidebar()',
  },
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

  private readonly burger = viewChild<ElementRef<HTMLButtonElement>>('burger');
  private readonly aside = viewChild<ElementRef<HTMLElement>>('aside');

  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  /** Emits once the new language file is in place, so `instant` is safe. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  private readonly navGroups: NavGroup[] = [
    {
      titleKey: 'nav.groups.academic',
      icon: 'pi pi-calendar',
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
      titleKey: 'nav.groups.teaching',
      icon: 'pi pi-book',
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
        {
          labelKey: 'grading.audit.title',
          route: '/grading/audit',
          perm: AppPermissions.gradeAuditView,
        },
      ],
    },
    {
      titleKey: 'nav.groups.people',
      icon: 'pi pi-users',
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
    {
      // Settings are their own group: they are where an administrator goes deliberately, not
      // somewhere to scroll past on the way to a page they use every day.
      titleKey: 'nav.groups.settings',
      icon: 'pi pi-cog',
      items: [
        {
          labelKey: 'nav.settings',
          route: '/settings',
          perm: AppPermissions.attendanceSettings,
        },
      ],
    },
    {
      titleKey: 'nav.groups.swaps',
      icon: 'pi pi-arrow-right-arrow-left',
      items: [
        {
          labelKey: 'swaps.myRequests',
          route: '/swaps',
          perm: AppPermissions.swapsView,
          exact: true,
        },
        {
          labelKey: 'swaps.proposals',
          route: '/swaps/proposals',
          perm: AppPermissions.swapsView,
        },
        {
          labelKey: 'swaps.review',
          route: '/swaps/review',
          perm: AppPermissions.swapsViewAll,
        },
      ],
    },
  ];

  /** The student sees a different shelf of the same app: their study, not the teaching tools. */
  readonly isStudent = computed(() => this.store.user()?.userType === UserType.Student);

  /** PanelMenu model: translated, permission-filtered, open by default. */
  readonly navModel = computed<MenuItem[]>(() => {
    this.langChanged();

    const link = (item: NavLink): MenuItem => ({
      label: this.translate.instant(item.labelKey),
      routerLink: item.route,
      routerLinkActiveOptions: { exact: !!item.exact },
      visible: this.store.has(item.perm),
    });

    const student = this.isStudent();
    const groups = this.navGroups
      .filter((group) => group.items.some((item) => this.store.has(item.perm)))
      .map((group) => ({
        label: this.translate.instant(
          student && group.titleKey === 'nav.groups.teaching' ? 'nav.groups.study' : group.titleKey,
        ),
        icon: group.icon,
        expanded: true,
        items: group.items
          // الجدول الأسبوعي lists the sections a student is enrolled in, which a TA never is:
          // for staff it was an empty grid beside البحث في الجدول, which does the same job properly.
          .filter((item) => !(item.route === '/sections/schedule' && !student))
          .map((item) => {
          const entry = link(item);
          // "درجاتي" is the student's own scores; the same page is the staff gradebook.
          if (student && item.route === '/grading') {
            entry.label = this.translate.instant('grading.myGrades');
          }
          if (student && item.route === '/sections') {
            entry.label = this.translate.instant('sections.mySections');
          }
          return entry;
          }),
      }))
      .filter((group) => group.items.length > 0);

    return [
      {
        label: this.translate.instant('nav.dashboard'),
        icon: 'pi pi-home',
        routerLink: '/',
        routerLinkActiveOptions: { exact: true },
      },
      ...groups,
      ...(this.store.has(AppPermissions.venuesView)
        ? [
            {
              label: this.translate.instant('venues.title'),
              icon: 'pi pi-building',
              routerLink: '/venues',
            },
          ]
        : []),
    ];
  });

  /** Translated year options for the sidebar context picker. */
  readonly yearOptions = computed<ShellOption[]>(() => {
    this.langChanged();
    return this.academic.years().map((year) => {
      const option = academicYearSelectOption(year);
      return {
        value: option.value,
        label: option.labelKey
          ? this.translate.instant(option.labelKey, option.labelParams)
          : option.label,
      };
    });
  });

  /** Translated term options for the sidebar context picker. */
  readonly termOptions = computed<ShellOption[]>(() => {
    this.langChanged();
    return this.academic.yearTerms().map((term) => {
      const option = termSelectOption(term);
      return {
        value: option.value,
        label: option.labelKey
          ? this.translate.instant(option.labelKey, option.labelParams)
          : option.label,
      };
    });
  });

  /** Header title: the longest nav route the current url belongs to. */
  readonly currentTitle = computed(() => {
    const match = this.currentMatch();
    // A student's own scores are «درجاتي», the same word the nav uses; the staff screen of the
    // same route is the sheet, and calling his page «شيت الدرجات» was the other name for it.
    if (this.isStudent() && match?.route === '/grading') return 'grading.myGrades';
    return match?.labelKey ?? 'app.name';
  });

  /** The bell's name carries the count that the badge shows visually. */
  readonly bellLabel = computed(() => {
    this.langChanged();
    const label = this.translate.instant('notifications.title');
    const count = this.notifications.unreadCount();
    return count > 0 ? `${label} (${count})` : label;
  });

  /** The route the header is describing. */
  private readonly currentMatch = computed(() => {
    const url = this.url().split(/[?#]/)[0];
    const candidates: { labelKey: string; route: string }[] = [
      ...this.navGroups.flatMap((group) => group.items),
      // Reached from a page rather than the nav, still worth naming.
      { labelKey: 'attendance.watch.title', route: '/attendance/watch' },
      { labelKey: 'attendance.title', route: '/attendance' },
      { labelKey: 'profile.title', route: '/students' },
      { labelKey: 'notifications.title', route: '/notifications' },
      { labelKey: 'venues.title', route: '/venues' },
      { labelKey: 'nav.dashboard', route: '/' },
    ].sort((a, b) => b.route.length - a.route.length);

    return (
      candidates.find(
        (entry) => url === entry.route || url.startsWith(`${entry.route}/`),
      ) ?? null
    );
  });

  constructor() {
    this.academic.init();
    this.notifications.refreshUnread();

    // Live push notifications; stopped on destroy (logout).
    this.notificationsLive.start();
    this.destroyRef.onDestroy(() => this.notificationsLive.stop());

    // A navigation from the drawer should not leave the drawer open.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.closeSidebar());

    // The drawer behaves like a modal sheet: the page behind it must not
    // scroll, keyboard users land inside it, and leaving it returns focus to
    // the button that opened it.
    let wasOpen = false;
    effect(() => {
      const open = this.sidebarOpen();
      if (open === wasOpen) return;
      wasOpen = open;
      document.body.classList.toggle('shell-drawer-open', open);
      queueMicrotask(() => {
        if (open) {
          this.aside()?.nativeElement.querySelector<HTMLElement>('a, button')?.focus();
        } else {
          this.burger()?.nativeElement.focus();
        }
      });
    });
  }

  toggleSidebar() {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
  }
}
