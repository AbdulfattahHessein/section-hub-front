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
    base200: '#f8f9fa',
    base300: '#e8eaed',
    baseContent: '#202124',
    primary: '#1a73e8',
    primaryContent: '#ffffff',
    secondary: '#9334e6',
    accent: '#12b5cb',
  }),
  theme('sectionhub-dark', true, {
    base: '#292a2d',
    base200: '#202124',
    base300: '#171717',
    baseContent: '#e8eaed',
    primary: '#8ab4f8',
    primaryContent: '#202124',
    secondary: '#c58af9',
    accent: '#78d9ec',
  }),

];

/** Quick lookup by theme name (case-sensitive, matches data-theme values). */
export function findTheme(name: string): ThemeInfo | undefined {
  return BUILTIN_THEMES.find((theme) => theme.name === name);
}
