# Optimus UI in section-hub-front

Notes for the DaisyUI → Optimus UI migration. Keep this file next to the code so
the next page follows the same rules.

## Installed packages

| Package                          | Why                                          |
| -------------------------------- | -------------------------------------------- |
| `@openng/optimus-ui`             | components                                   |
| `@openng/optimus-ui-themes`      | `Aura` preset                                |
| `@openng/optimus-ui-tailwindcss` | `@utility` classes + `primary`/`surface` scales |

## Application config (`src/app/app.config.ts`)

```ts
provideOptimus({
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: '.dark',
      // Tailwind is `theme, base, components, utilities`; placing Optimus after
      // `base` and before `utilities` lets a page override a component with a
      // plain utility class.
      cssLayer: { name: 'optimus', order: 'theme, base, optimus' },
    },
  },
  translation: OPTIMUS_TRANSLATIONS.ar,
  ripple: true,
  // Overlays (dialog, select panel, popup menu, paginator dropdown) go to
  // <body> by default, so call sites do not repeat appendTo="body".
  overlayAppendTo: 'body',
});
```

Other useful options (see `@openng/optimus-ui/types/openng-optimus-ui-config`):

- `inputVariant: 'outlined' | 'filled'` — default input look.
- `zIndex: { overlay, modal, ... }` — stacking scale.
- `overlayOptions` — CDK overlay defaults.
- `csp: { nonce }` — when a Content-Security-Policy blocks inline styles.

## Tailwind

`src/styles.css` imports, in this order:

```css
@import 'tailwindcss';
@import '@openng/optimus-ui-tailwindcss';
```

The plugin adds `@utility` classes backed by Optimus tokens:

| Utility                   | Token                        |
| ------------------------- | ---------------------------- |
| `text-color`              | `--p-text-color`             |
| `text-muted-color`        | `--p-text-muted-color`       |
| `border-surface`          | `--p-content-border-color`   |
| `bg-emphasis`             | `--p-content-hover-background` |
| `bg-highlight`            | `--p-highlight-background`   |
| `bg-highlight-emphasis`   | `--p-highlight-focus-background` |
| `rounded-border`          | `--p-content-border-radius`  |

Palettes available as normal Tailwind colours: `primary-*` and `surface-*`.
For anything else use the primitive CSS variable directly, e.g.
`text-[var(--p-green-500)]` or a tint:

```html
<span class="bg-[color-mix(in_oklab,var(--p-blue-500)_14%,var(--p-content-background))]">
```

### Conventions

- **Mobile first.** Base classes describe the phone layout; add `sm:` / `md:` /
  `lg:` for larger screens. Never start from the desktop layout and undo it.
- No page-level stylesheet for new pages. Layout, spacing and colour live in the
  template; only library-generated DOM (p-table internals, popup menus) may need
  a small global rule in `src/styles.css`, namespaced with a page prefix.
- Cards/list switch: `BreakpointObserver` + `min-width: 40rem` — cards below,
  table above, with the select-button as a manual override.
- Dialogs: `<p-dialog [visible]="true" (visibleChange)="…" [modal]="true"
  [style]="{ width: '32rem' }" [breakpoints]="{ '640px': '92vw' }">` plus a
  `<ng-template #footer>`; the page owns existence with `@if`.
- Optimus `p-select` / `p-checkbox` bind through `ngModel` with
  `[ngModelOptions]="{ standalone: true }"` when the surrounding form uses
  signal forms.
- `p-menu` puts `MenuItem.styleClass` on the `<li>`, not the link. The global
  `.um-menu` helpers in `styles.css` map `um-menu__danger` to the red token.
- `p-tag` severities: `success | info | warn | danger | secondary | contrast`
  (there is no `primary`).

## RTL

Optimus reads the document `dir` attribute only (`<html dir="rtl">` via
`LanguageService`); there is no JS configuration. Use logical Tailwind spacing
(`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`) in templates.

## i18n

`src/app/core/optimus/optimus.translations.ts` holds the Arabic strings passed to
`provideOptimus({ translation })`, so built-in labels (paginator rows-per-page,
select empty message …) follow the app language.

## Checklist for a page migration

1. Replace shared DaisyUI wrappers with Optimus components.
2. Style with Tailwind utilities (`text-color`, `border-surface`, …) — no new
   component CSS.
3. Use `overlayAppendTo: 'body'` instead of per-component `appendTo`.
4. Verify keyboard behaviour (Escape, focus trap, tab order) and RTL.
5. `npm run build`, then check the page in both themes and at 360 px / 768 px /
   1280 px.
