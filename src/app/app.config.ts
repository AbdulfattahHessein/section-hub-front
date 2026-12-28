import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withInMemoryScrolling, withPreloading } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideHotToastConfig } from '@ngxpert/hot-toast';
import { provideOptimus } from '@openng/optimus-ui/config';
import { OPTIMUS_TRANSLATIONS } from './core/optimus/optimus.translations';
import { SectionHubPreset } from './core/optimus/sectionhub.preset';
import { DEBOUNCE_EVENT_PLUGIN_PROVIDER } from './shared/events/debounce-event.plugin';
import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth.interceptor';
import { csrfInterceptor } from './core/http/csrf.interceptor';
import { toastInterceptor } from './core/http/toast.interceptor';
import { LanguageService } from './core/i18n/language.service';
import { ThemeService } from './core/theme/theme.service';
import { IdlePreloadingStrategy } from './core/routing/idle-preloading.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    DEBOUNCE_EVENT_PLUGIN_PROVIDER,
    provideBrowserGlobalErrorListeners(),
    provideOptimus({
      // Aura's structure with SectionHub's blue/grey tokens, so Optimus
      // components and the Tailwind palette share one identity.
      // The `optimus` layer sits above Tailwind's base but below its utilities,
      // so a page can still nudge a component with plain utility classes.
      theme: {
        preset: SectionHubPreset,
        options: {
          darkModeSelector: '.dark',
          cssLayer: { name: 'optimus', order: 'theme, base, optimus' },
        },
      },
      translation: OPTIMUS_TRANSLATIONS.ar,
      ripple: true,
      // Dialogs, menus and dropdowns escape the page's stacking/overflow context
      // without every call site repeating `appendTo="body"`.
      overlayAppendTo: 'body',
    }),
    provideRouter(
      routes,
      // Lazy feature chunks are fetched while the browser is idle after first
      // paint, so navigating to a page is instant without slowing the initial load.
      withPreloading(IdlePreloadingStrategy),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([csrfInterceptor, authInterceptor, toastInterceptor])),
    provideHotToastConfig({
      position: 'top-right',
      duration: 4000,
      dismissible: true,
      style: {
        background: 'var(--color-base-100)',
        color: 'var(--color-base-content)',
        border: '1px solid var(--color-base-300)',
      },
    }),
    provideTranslateService({
      // The version in the query is what makes a deploy visible: without it a browser keeps
      // the old language file for hours and the screen shows raw keys. Bump it when the
      // translation files change.
      loader: provideTranslateHttpLoader({ prefix: './i18n/', suffix: '.json?v=2026-12-28-10' }),
      fallbackLang: 'en',
    }),
    provideAppInitializer(() => {
      const lang = inject(LanguageService);
      return lang.init();
    }),
    provideAppInitializer(() => {
      const theme = inject(ThemeService);
      theme.init();
    }),
    // No AuthStore initializer on purpose: awaiting GET /api/auth/me here used
    // to stall the first paint of every visit (including the login page).
    // The route guards trigger and await the probe instead (see auth.guard.ts).
  ],
};
