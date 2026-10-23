import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideHotToastConfig } from '@ngxpert/hot-toast';
import { provideOptimus } from '@openng/optimus-ui/config';
import { OPTIMUS_TRANSLATIONS } from './core/optimus/optimus.translations';
import { SectionHubPreset } from './core/optimus/sectionhub.preset';
import { DEBOUNCE_EVENT_PLUGIN_PROVIDER } from './shared/events/debounce-event.plugin';
import { routes } from './app.routes';
import { AuthStore } from './core/auth/auth.store';
import { authInterceptor } from './core/http/auth.interceptor';
import { toastInterceptor } from './core/http/toast.interceptor';
import { LanguageService } from './core/i18n/language.service';
import { ThemeService } from './core/theme/theme.service';
import { DialogOverlayContainer } from './shared/modal/dialog-overlay-container';

export const appConfig: ApplicationConfig = {
  providers: [
    DEBOUNCE_EVENT_PLUGIN_PROVIDER,
    { provide: OverlayContainer, useClass: DialogOverlayContainer },
    provideBrowserGlobalErrorListeners(),
    provideOptimus({
      // Aura's structure with SectionHub's blue/grey tokens, so Optimus
      // components and the remaining DaisyUI shell share one palette.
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
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withInterceptors([authInterceptor, toastInterceptor])),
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
      loader: provideTranslateHttpLoader({ prefix: './i18n/', suffix: '.json' }),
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
    provideAppInitializer(() => {
      const store = inject(AuthStore);
      return store.init();
    }),
  ],
};
