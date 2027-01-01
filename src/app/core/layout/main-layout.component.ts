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
import { RequestNoticeStore } from '../http/request-notice.store';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsLiveService } from '../notifications/notifications-live.service';
import { AcademicContextService } from '../academic/academic-context.service';
import { AuthStore } from '../auth/auth.store';
import { AppPermissions } from '../auth/permissions';
import { AREA_CONFIG, NavLink } from './area-config';
import { LanguageService } from '../i18n/language.service';
import { ThemeService } from '../theme/theme.service';
import { UserMenuComponent } from './user-menu/user-menu.component';
import { academicYearSelectOption, termSelectOption } from '../../shared/utils/academic-options';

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
  /** A throttle or a server restart, said once with the way to repeat the request. */
  readonly notices = inject(RequestNoticeStore);

  readonly store = inject(AuthStore);
  readonly lang = inject(LanguageService);
  readonly theme = inject(ThemeService);
  readonly notifications = inject(NotificationsService);
  readonly notificationsLive = inject(NotificationsLiveService);
  readonly academic = inject(AcademicContextService);
  readonly P = AppPermissions;
  /** What this area's shell shows. The area's route provides it; the shell never asks who is signed in. */
  readonly area = inject(AREA_CONFIG);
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

  private readonly navGroups = this.area.navGroups;

  /** A link without a permission belongs to everyone in the area; one with a permission is gated. */
  private allowed(item: NavLink): boolean {
    return !item.perm || this.store.has(item.perm);
  }

  /** PanelMenu model: translated, permission-filtered, open by default. */
  readonly navModel = computed<MenuItem[]>(() => {
    this.langChanged();

    const link = (item: NavLink): MenuItem => ({
      label: this.translate.instant(item.labelKey),
      routerLink: item.route,
      routerLinkActiveOptions: { exact: !!item.exact },
      visible: this.allowed(item),
    });

    const groups = this.navGroups
      .filter((group) => group.items.some((item) => this.allowed(item)))
      .map((group) => ({
        label: this.translate.instant(group.titleKey),
        icon: group.icon,
        expanded: true,
        items: group.items.map((item) => link(item)),
      }));

    return [
      {
        label: this.translate.instant('nav.dashboard'),
        icon: 'pi pi-home',
        routerLink: this.area.homeRoute,
        routerLinkActiveOptions: { exact: true },
      },
      ...(this.area.topLinks ?? [])
        .filter((item) => this.allowed(item))
        .map((item) => link(item)),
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
      ...this.area.extraTitles,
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
