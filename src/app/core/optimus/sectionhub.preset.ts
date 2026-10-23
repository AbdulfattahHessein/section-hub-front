import { definePreset } from '@openng/optimus-ui-themes';
import Aura from '@openng/optimus-ui-themes/aura';

/**
 * SectionHub brand on top of Aura.
 *
 * Aura ships an emerald primary and neutral zinc surfaces; SectionHub is blue
 * with Google's grey scale (see `src/sectionhub.theme.css`). Only the semantic
 * layer is overridden here, so component structure, radii and spacing stay
 * Aura's — the component CSS keeps working instead of being forked.
 *
 * The light/dark values mirror the DaisyUI themes one-to-one while DaisyUI is
 * still mounted; when it is removed this file becomes the single source.
 */
const surfaceLight = {
  0: '#ffffff',
  50: '#f8f9fa',
  100: '#f1f3f4',
  200: '#e8eaed',
  300: '#dadce0',
  400: '#bdc1c6',
  500: '#9aa0a6',
  // 600+ double as secondary text (e.g. `p-tag` secondary), so they stay dark
  // enough for AA on the 50/100 surfaces.
  600: '#5f6368',
  700: '#3c4043',
  800: '#202124',
  900: '#171717',
  950: '#171717',
};

const surfaceDark = {
  0: '#e8eaed',
  50: '#f1f3f4',
  100: '#e8eaed',
  200: '#dadce0',
  300: '#bdc1c6',
  400: '#9aa0a6',
  500: '#80868b',
  600: '#5f6368',
  700: '#3c4043',
  800: '#333438',
  900: '#292a2d',
  950: '#202124',
};

export const SectionHubPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#e8f0fe',
      100: '#d2e3fc',
      200: '#aecbfa',
      300: '#8ab4f8',
      400: '#669df6',
      500: '#1a73e8',
      600: '#1765c8',
      700: '#1257ad',
      800: '#0b4a8f',
      900: '#083b73',
      950: '#062a52',
    },
    colorScheme: {
      light: {
        surface: surfaceLight,
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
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
          color: '#202124',
          placeholderColor: surfaceLight[700],
          iconColor: surfaceLight[700],
        },
        text: {
          color: '#202124',
          hoverColor: '#111827',
          mutedColor: surfaceLight[700],
          hoverMutedColor: surfaceLight[800],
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
          borderColor: '#3f4043',
          hoverBorderColor: surfaceDark[600],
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
    // Google-style segmented control (view switch). Aura's light unchecked
    // text is surface.500 on surface.100 (~2.3:1), and its dark track is the
    // same colour as the page, so the control read as one flat block.
    togglebutton: {
      content: {
        // The selected segment is white on light grey and mid grey on dark
        // grey; a slightly stronger shadow lifts it off the track.
        checkedShadow: '0 1px 2px rgba(0, 0, 0, 0.16), 0 1px 3px rgba(0, 0, 0, 0.08)',
      },
      colorScheme: {
        light: {
          root: {
            background: surfaceLight[100],
            checkedBackground: surfaceLight[100],
            hoverBackground: surfaceLight[200],
            borderColor: surfaceLight[300],
            color: surfaceLight[700],
            hoverColor: surfaceLight[800],
            // Icon-only switch: the checked icon inherits the root colour, so
            // the brand blue is what marks the active view.
            checkedColor: '{primary.color}',
            checkedBorderColor: surfaceLight[300],
          },
          content: { checkedBackground: '#ffffff' },
          icon: {
            color: surfaceLight[700],
            hoverColor: surfaceLight[800],
            // The switch is icon-only now: a blue selected icon carries the
            // active state, not just the white chip.
            checkedColor: '{primary.color}',
          },
        },
        dark: {
          root: {
            background: surfaceDark[800],
            checkedBackground: surfaceDark[800],
            hoverBackground: surfaceDark[700],
            borderColor: surfaceDark[500],
            color: surfaceDark[300],
            hoverColor: surfaceDark[0],
            checkedColor: surfaceDark[0],
            checkedBorderColor: surfaceDark[500],
          },
          content: { checkedBackground: surfaceDark[600] },
          icon: {
            color: surfaceDark[300],
            hoverColor: surfaceDark[0],
            checkedColor: surfaceDark[0],
          },
        },
      },
    },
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
