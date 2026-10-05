import { Service, signal } from '@angular/core';

const STORAGE_KEY = 'sectionhub.theme';

export const LIGHT_THEME = 'sectionhub';

export const DARK_THEME = 'sectionhub-dark';

/**
 * App theme switch (sectionhub/sectionhub-dark DaisyUI pair).
 * - Persists the choice in localStorage.
 * - Falls back to the OS preference on first run.
 * - Keeps the `dark` class on <html> in sync (Tailwind class-based dark mode).
 */
@Service()
export class ThemeService {
  readonly dark = signal(false);
  private loaded = false;

  init(): void {
    if (this.loaded) return;
    this.loaded = true;
    const stored = localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.apply(stored ? stored === DARK_THEME : prefersDark);
  }

  toggle(): void {
    this.apply(!this.dark());
  }

  private apply(isDark: boolean): void {
    this.dark.set(isDark);
    // DaisyUI theme sync (data-theme drives btn/card/modal/etc colors)
    document.documentElement.setAttribute('data-theme', isDark ? DARK_THEME : LIGHT_THEME);
    localStorage.setItem(STORAGE_KEY, isDark ? DARK_THEME : LIGHT_THEME);
  }
}
