import { Service, signal } from '@angular/core';

const STORAGE_KEY = 'sectionhub.theme';

/**
 * Light/dark theme switch.
 * - Persists the choice in localStorage.
 * - Falls back to the OS preference on first run.
 * - Toggles the `dark` class on <html> (Tailwind class-based dark mode).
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
    this.apply(stored ? stored === 'dark' : prefersDark);
  }

  toggle(): void {
    this.apply(!this.dark());
  }

  private apply(isDark: boolean): void {
    this.dark.set(isDark);
    document.documentElement.classList.toggle('dark', isDark);
    // DaisyUI theme sync (data-theme drives btn/card/modal/etc colors)
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
  }
}
