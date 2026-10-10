import { DestroyRef, Directive, ElementRef, OnInit, Renderer2, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import type { Subscription } from 'rxjs';

const CLEAR_SVG =
  `<svg class="h-3.5 w-3.5 opacity-60" xmlns="http://www.w3.org/2000/svg" fill="none" ` +
  `viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true">` +
  `<path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>`;

/**
 * Auto-applied to every `input[type=search]` (no template changes needed —
 * just import this directive in the owning standalone component).
 * Hides nothing by itself (see the global rule in styles.css); it appends
 * an app-select-style clear button that empties the input and re-emits
 * `input` so signal forms / bindings update, then keeps focus for typing.
 */
@Directive({
  selector: 'input[type=search]',
  standalone: true,
})
export class SearchClearDirective implements OnInit {
  private readonly host = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  private wrapper: HTMLDivElement | null = null;
  private unlistenInput: (() => void) | null = null;
  private langSub: Subscription | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.teardown());
  }

  ngOnInit() {
    const input = this.host.nativeElement;
    const parent = input.parentNode;
    if (!parent || input.closest('[data-search-clear]')) return;

    const wrapper = this.renderer.createElement('div') as HTMLDivElement;
    this.renderer.addClass(wrapper, 'relative');
    this.renderer.addClass(wrapper, 'w-full');
    this.renderer.setAttribute(wrapper, 'data-search-clear', '');
    this.renderer.insertBefore(parent, wrapper, input);
    this.renderer.appendChild(wrapper, input);
    this.renderer.addClass(input, 'pe-9');
    this.wrapper = wrapper;

    const button = this.renderer.createElement('button') as HTMLButtonElement;
    this.renderer.setAttribute(button, 'type', 'button');
    for (const cls of ['btn', 'btn-ghost', 'btn-xs', 'btn-circle', 'absolute', 'end-2', 'top-1/2', '-translate-y-1/2']) {
      this.renderer.addClass(button, cls);
    }
    button.innerHTML = CLEAR_SVG;
    this.updateLabel(button);
    this.renderer.listen(button, 'mousedown', (e: MouseEvent) => e.preventDefault());
    this.renderer.listen(button, 'click', () => {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      this.toggle(button, input);
      input.focus();
    });
    this.renderer.appendChild(wrapper, button);
    this.renderer.setStyle(button, 'display', input.value ? '' : 'none');

    this.unlistenInput = this.renderer.listen(input, 'input', () => this.toggle(button, input));
    this.langSub = this.translate.onLangChange.subscribe(() => this.updateLabel(button));
  }

  private toggle(button: HTMLButtonElement, input: HTMLInputElement) {
    this.renderer.setStyle(button, 'display', input.value ? '' : 'none');
  }

  private updateLabel(button: HTMLButtonElement) {
    this.renderer.setAttribute(button, 'aria-label', this.translate.instant('common.clear'));
  }

  private teardown() {
    this.langSub?.unsubscribe();
    this.unlistenInput?.();
    // Restore the original DOM (move the input back, drop the wrapper).
    if (this.wrapper) {
      const input = this.host.nativeElement;
      const parent = this.wrapper.parentNode;
      if (parent) this.renderer.insertBefore(parent, input, this.wrapper);
      this.wrapper.remove();
      this.wrapper = null;
    }
  }
}
