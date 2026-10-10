import { Service, computed, signal } from '@angular/core';
import { findTheme } from './theme.registry';

const STORAGE_KEY = 'sectionhub.theme';

export const LIGHT_THEME = 'sectionhub';

export const DARK_THEME = 'sectionhub-dark';

/**
 * App theme system:
 * - Any registered DaisyUI theme (stock or SectionHub's own)
 *   can be active; the choice persists in localStorage.
 * - First run falls back to the OS preference.
 * - Keeps the `dark` class on <html> in sync (Tailwind
 *   class-based dark mode).
 */
@Service()
export class ThemeService {
  readonly currentTheme = signal<string>(LIGHT_THEME);

  /** True when the active theme is a dark theme. */
  readonly dark = computed(() => findTheme(this.currentTheme())?.dark ?? false);

  private loaded = false;

  init() {
    if (this.loaded) return;
    this.loaded = true;
    const stored = localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.currentTheme.set(
      stored && findTheme(stored) ? stored : prefersDark ? DARK_THEME : LIGHT_THEME,
    );
    this.applyToDom();
  }

  /** Switch to any registered theme (no-op for unknown names). */
  setTheme(name: string) {
    if (!findTheme(name) || name === this.currentTheme()) return;
    this.currentTheme.set(name);
    try {
      localStorage.setItem(STORAGE_KEY, name);
    } catch {
      /* storage unavailable */
    }
    this.applyToDom();
  }

  /** Quick light/dark switch (used by the sun/moon button). */
  toggle() {
    const name = this.currentTheme();
    if (name === LIGHT_THEME) return this.setTheme(DARK_THEME);
    if (name === DARK_THEME) return this.setTheme(LIGHT_THEME);
    // Stock theme: jump to a generic theme of the opposite scheme.
    this.setTheme(findTheme(name)?.dark ? 'light' : 'dark');
  }

  private applyToDom() {
    document.documentElement.setAttribute('data-theme', this.currentTheme());
    document.documentElement.classList.toggle('dark', this.dark());
  }
}
