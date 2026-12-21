import { definePreset } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';

/**
 * SectionHub brand on top of Aura.
 *
 * Aura ships an emerald primary and neutral zinc surfaces; SectionHub is teal
 * with a warm stone neutral scale (see `src/sectionhub.theme.css`). Only the
 * semantic layer is overridden here, so component structure, radii and spacing
 * stay Aura's - the component CSS keeps working instead of being forked.
 *
 * The light/dark values mirror the Tailwind palette in
 * `src/sectionhub.theme.css`, so the two layers stay one identity.
 */
const surfaceLight = {
  0: '#ffffff',
  50: '#fafaf9',
  100: '#f5f5f4',
  200: '#e7e5e4',
  300: '#d6d3d1',
  400: '#a8a29e',
  500: '#78716c',
  // 600+ double as secondary text (e.g. `p-tag` secondary), so they stay dark
  // enough for AA on the 50/100 surfaces.
  600: '#57534e',
  700: '#44403c',
  800: '#292524',
  900: '#1c1917',
  950: '#0c0a09',
};

const surfaceDark = {
  0: '#fafaf9',
  50: '#f5f5f4',
  100: '#e7e5e4',
  200: '#d6d3d1',
  // 300 is the muted text step: #a8a29e stays ≈7:1 on the panel below.
  300: '#a8a29e',
  400: '#78716c',
  500: '#57534e',
  600: '#44403c',
  700: '#33302d',
  800: '#292624',
  900: '#1f1c1a',
  950: '#171412',
};

export const SectionHubPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f0fdfa',
      100: '#ccfbf1',
      200: '#99f6e4',
      300: '#5eead4',
      400: '#2dd4bf',
      500: '#14b8a6',
      600: '#0d9488',
      700: '#0f766e',
      800: '#115e59',
      900: '#134e4a',
      950: '#042f2e',
    },
    colorScheme: {
      light: {
        surface: surfaceLight,
        primary: {
          color: '{primary.700}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.800}',
          activeColor: '{primary.900}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}',
        },
        formField: {
          background: '#ffffff',
          borderColor: surfaceLight[300],
          hoverBorderColor: surfaceLight[400],
          focusBorderColor: '{primary.color}',
          color: '#1c1917',
          placeholderColor: surfaceLight[500],
          iconColor: surfaceLight[600],
        },
        text: {
          color: '#1c1917',
          hoverColor: '#0c0a09',
          mutedColor: surfaceLight[600],
          hoverMutedColor: surfaceLight[700],
        },
        content: {
          background: '#ffffff',
          hoverBackground: surfaceLight[100],
          borderColor: surfaceLight[200],
        },
        overlay: {
          select: { background: '#ffffff', borderColor: surfaceLight[200] },
          popover: { background: '#ffffff', borderColor: surfaceLight[200] },
          modal: { background: '#ffffff', borderColor: surfaceLight[200] },
        },
      },
      dark: {
        surface: surfaceDark,
        primary: {
          // Aura borrows `primary.400` in dark mode; Google's dark blue is the
          // 300 step, so name it instead of shifting the whole palette.
          color: '{primary.300}',
          contrastColor: surfaceLight[900],
          hoverColor: '{primary.200}',
          activeColor: '{primary.100}',
        },
        highlight: {
          background: 'color-mix(in srgb, {primary.300}, transparent 84%)',
          focusBackground: 'color-mix(in srgb, {primary.300}, transparent 76%)',
          color: '{primary.100}',
          focusColor: '{primary.50}',
        },
        formField: {
          background: surfaceDark[950],
          borderColor: surfaceDark[600],
          hoverBorderColor: surfaceDark[500],
          focusBorderColor: '{primary.color}',
          color: surfaceDark[0],
          placeholderColor: surfaceDark[400],
          iconColor: surfaceDark[400],
        },
        text: {
          color: surfaceDark[0],
          hoverColor: '#ffffff',
          // Aura's muted is surface.400 (#9aa0a6): 5.4:1 WCAG but only Lc 47
          // APCA on the #292a2d panel, which is weak for 11–12px labels.
          // surface.300 keeps the muted role distinct from body text while
          // reaching ~Lc 59.
          mutedColor: surfaceDark[300],
          hoverMutedColor: surfaceDark[200],
        },
        content: {
          background: surfaceDark[900],
          hoverBackground: surfaceDark[800],
          borderColor: surfaceDark[700],
        },
        overlay: {
          select: { background: surfaceDark[900], borderColor: surfaceDark[700] },
          popover: { background: surfaceDark[900], borderColor: surfaceDark[700] },
          modal: { background: surfaceDark[900], borderColor: surfaceDark[700] },
        },
      },
    },
  },
  components: {
    // The view switch (selectbutton) is not themed here: `.view-switch` in
    // styles.css replaces the track-and-chip look with one flat bordered group.
    //
    // Outlined/text "secondary" is the quiet toolbar button (import, clear).
    // Aura draws it in surface.500, which is not a text colour on white.
    button: {
      colorScheme: {
        light: {
          outlined: {
            primary: {
              borderColor: '{primary.300}',
              color: '{primary.color}',
              hoverBackground: '{primary.50}',
              activeBackground: '{primary.100}',
            },
            secondary: {
              borderColor: surfaceLight[300],
              color: surfaceLight[700],
              hoverBackground: surfaceLight[100],
              activeBackground: surfaceLight[200],
            },
            // Aura's outlined green/red are the 500 steps; on white they read
            // at ~2:1. The 700 step keeps the white-on-tinted bulk bar legible.
            success: {
              borderColor: '{green.300}',
              color: '{green.700}',
              hoverBackground: '{green.50}',
              activeBackground: '{green.100}',
            },
            danger: {
              borderColor: '{red.300}',
              color: '{red.700}',
              hoverBackground: '{red.50}',
              activeBackground: '{red.100}',
            },
          },
          text: {
            secondary: {
              color: surfaceLight[700],
              hoverBackground: surfaceLight[100],
              activeBackground: surfaceLight[200],
            },
          },
        },
        dark: {
          outlined: {
            secondary: {
              borderColor: surfaceDark[500],
              color: surfaceDark[200],
              hoverBackground: surfaceDark[800],
              activeBackground: surfaceDark[700],
            },
          },
        },
      },
    },
    // Badges sit inside dense rows, so they run one step below body copy
    // (12px/600) instead of Aura's 14px/700.
    tag: {
      root: {
        fontSize: '0.75rem',
        fontWeight: '600',
        padding: '0.1875rem 0.5rem',
      },
    },
    datatable: {
      colorScheme: {
        light: {
          root: { borderColor: surfaceLight[200] },
          row: { stripedBackground: surfaceLight[50] },
        },
        dark: {
          root: { borderColor: surfaceDark[700] },
          // Aura uses surface.950 here, which reads as a black stripe on the
          // #292a2d panel; one step above the panel keeps the rows readable.
          row: { stripedBackground: surfaceDark[800] },
        },
      },
    },
  },
});
