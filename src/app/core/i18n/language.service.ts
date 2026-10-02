import { Injectable, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, tap } from 'rxjs';

export type Lang = 'ar' | 'en';

const STORAGE_KEY = 'sectionhub.lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly langSig = signal<Lang>(this.initial());
  readonly lang = this.langSig.asReadonly();
  readonly isRtl = computed(() => this.langSig() === 'ar');

  constructor() {
    this.translate.addLangs(['ar', 'en']);
    this.translate.setFallbackLang('en');
    this.apply();
  }

  /** Called via provideAppInitializer — loads the saved language file. */
  init(): Observable<unknown> {
    const lang = this.langSig();
    this.apply();
    return this.translate.use(lang).pipe(
      tap(() => this.langSig.set(lang)),
      tap({ error: () => this.langSig.set(lang) }),
    );
  }

  toggle(): void {
    this.set(this.langSig() === 'ar' ? 'en' : 'ar').subscribe();
  }

  set(lang: Lang): Observable<unknown> {
    this.langSig.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.apply();
    return this.translate.use(lang);
  }

  private initial(): Lang {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  }

  private apply(): void {
    const lang = this.langSig();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
