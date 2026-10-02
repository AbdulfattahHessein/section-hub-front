import { Injectable, computed, signal } from '@angular/core';
import { Lang, TransKey, translations } from './translations';

const STORAGE_KEY = 'sectionhub.lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly langSig = signal<Lang>(this.initial());
  readonly lang = this.langSig.asReadonly();
  readonly isRtl = computed(() => this.langSig() === 'ar');

  constructor() {
    this.apply();
  }

  private initial(): Lang {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'ar';
  }

  t(key: TransKey): string {
    return translations[this.langSig()][key] ?? key;
  }

  toggle(): void {
    this.set(this.langSig() === 'ar' ? 'en' : 'ar');
  }

  set(lang: Lang): void {
    this.langSig.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.apply();
  }

  private apply(): void {
    const lang = this.langSig();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
