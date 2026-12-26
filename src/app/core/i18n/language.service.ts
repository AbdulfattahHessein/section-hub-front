import { Service, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Optimus } from '@openng/optimus-ui/config';
import { OPTIMUS_TRANSLATIONS } from '../optimus/optimus.translations';

export type Lang = 'ar' | 'en';

const STORAGE_KEY = 'sectionhub.lang';

@Service()
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly optimus = inject(Optimus);
  private readonly langSig = signal<Lang>(this.initial());
  readonly lang = this.langSig.asReadonly();
  readonly isRtl = computed(() => this.langSig() === 'ar');

  constructor() {
    this.translate.addLangs(['ar', 'en']);
    this.translate.setFallbackLang('en');
    this.apply();
  }

  /**
   * Called via provideAppInitializer — starts loading the saved language file
   * without blocking bootstrap: the initializer returns immediately, first
   * paint does not wait on the i18n round-trip, and translated strings pop in
   * as soon as the file lands (the constructor already applied lang/dir).
   */
  /**
   * Resolves once the language file is in memory. Returning the promise keeps the first
   * screen (the login page) from painting raw keys like "auth.email" before ar.json lands.
   */
  init() {
    const lang = this.langSig();
    this.apply();
    return new Promise<void>((resolve) => {
      this.translate.use(lang).subscribe({
        next: () => {
          this.langSig.set(lang);
          resolve();
        },
        error: () => {
          this.langSig.set(lang);
          resolve();
        },
      });
    });
  }

  toggle() {
    this.set(this.langSig() === 'ar' ? 'en' : 'ar').subscribe();
  }

  set(lang: Lang) {
    this.langSig.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.apply();
    return this.translate.use(lang);
  }

  private initial() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  }

  private apply() {
    const lang = this.langSig();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    // Component-level strings (date pickers, filters, paginators) live inside
    // Optimus, so they have to follow the same switch as ngx-translate.
    this.optimus.setTranslation(OPTIMUS_TRANSLATIONS[lang]);
  }
}
