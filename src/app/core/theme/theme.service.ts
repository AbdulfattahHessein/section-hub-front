import { Service, signal } from '@angular/core';

const STORAGE_KEY = 'sectionhub.theme';

export const LIGHT_THEME = 'emerald';
export const DARK_THEME = 'forest';

const DARK_VALUES = new Set(['forest', 'sectionhub-dark', 'dark']);

/**
 * App theme switch (emerald/forest DaisyUI pair).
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
    this.apply(stored ? DARK_VALUES.has(stored) : prefersDark);
  }

  toggle(): void {
    this.apply(!this.dark());
  }

  private apply(isDark: boolean): void {
    this.dark.set(isDark);
    document.documentElement.classList.toggle('dark', isDark);
    // DaisyUI theme sync (data-theme drives btn/card/modal/etc colors)
    document.documentElement.setAttribute('data-theme', isDark ? DARK_THEME : LIGHT_THEME);
    localStorage.setItem(STORAGE_KEY, isDark ? DARK_THEME : LIGHT_THEME);
  }
}
