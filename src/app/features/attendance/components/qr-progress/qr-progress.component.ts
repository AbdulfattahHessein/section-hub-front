import { Component, computed, input } from '@angular/core';

/**
 * The rotation countdown, drawn as a rounded-square ring that hugs the QR card. A circle around
 * a square code reads as two unrelated shapes; matching the card's own corner radius makes the
 * code and its countdown one object.
 */
@Component({
  selector: 'app-qr-progress',
  template: `
    <svg class="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" aria-hidden="true">
      <path [attr.d]="path()" fill="none" stroke="var(--p-content-border-color)" stroke-width="2" />
      <path
        [attr.d]="path()"
        fill="none"
        stroke="var(--p-primary-color)"
        stroke-width="2"
        stroke-linecap="round"
        pathLength="100"
        stroke-dasharray="100"
        [attr.stroke-dashoffset]="dashOffset()"
        class="transition-[stroke-dashoffset] duration-1000 ease-linear"
      />
    </svg>
  `,
})
export class QrProgressComponent {
  /** How much of the current rotation is left, from 0 to 1. */
  readonly progress = input.required<number>();

  /**
   * The ring's corner radius, in the 100-unit viewBox. It is the card's radius plus the gap
   * between them, so the two outlines stay concentric however large the code is drawn.
   */
  readonly radius = input(13);

  readonly dashOffset = computed(() => 100 * (1 - Math.min(1, Math.max(0, this.progress()))));

  readonly path = computed(() => {
    const r = Math.min(45, Math.max(2, this.radius()));
    const min = 1;
    const max = 99;
    return [
      `M ${min + r},${min}`,
      `H ${max - r}`,
      `A ${r},${r} 0 0 1 ${max},${min + r}`,
      `V ${max - r}`,
      `A ${r},${r} 0 0 1 ${max - r},${max}`,
      `H ${min + r}`,
      `A ${r},${r} 0 0 1 ${min},${max - r}`,
      `V ${min + r}`,
      `A ${r},${r} 0 0 1 ${min + r},${min}`,
      'Z',
    ].join(' ');
  });
}
