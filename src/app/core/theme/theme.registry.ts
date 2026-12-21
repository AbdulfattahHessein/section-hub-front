/**
 * Theme registry: SectionHub's own theme pair.
 * Colors are each theme's own tokens (static, so a theme can be
 * previewed in the picker before it is applied). `dark` mirrors
 * each theme's color-scheme.
 */
export interface ThemeInfo {
  name: string;
  dark: boolean;
  base: string;
  base200: string;
  base300: string;
  baseContent: string;
  primary: string;
  primaryContent: string;
  secondary: string;
  accent: string;
}

interface ThemeColors {
  base: string;
  base200: string;
  base300: string;
  baseContent: string;
  primary: string;
  primaryContent: string;
  secondary: string;
  accent: string;
}

function theme(name: string, dark: boolean, colors: ThemeColors): ThemeInfo {
  return { name, dark, ...colors };
}

export const BUILTIN_THEMES: ThemeInfo[] = [
  // SectionHub identity pair (defined in sectionhub.theme.css)
  theme('sectionhub', false, {
    base: '#ffffff',
    base200: '#fafaf9',
    base300: '#e7e5e4',
    baseContent: '#1c1917',
    primary: '#0f766e',
    primaryContent: '#ffffff',
    secondary: '#57534e',
    accent: '#d97706',
  }),
  theme('sectionhub-dark', true, {
    base: '#1f1c1a',
    base200: '#171412',
    base300: '#33302d',
    baseContent: '#f5f5f4',
    primary: '#5eead4',
    primaryContent: '#1c1917',
    secondary: '#d6d3d1',
    accent: '#fbbf24',
  }),

];

/** Quick lookup by theme name (case-sensitive, matches data-theme values). */
export function findTheme(name: string): ThemeInfo | undefined {
  return BUILTIN_THEMES.find((theme) => theme.name === name);
}
