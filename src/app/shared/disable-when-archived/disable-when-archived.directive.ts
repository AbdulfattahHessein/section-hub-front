import { Directive, DestroyRef, ElementRef, Renderer2, inject } from '@angular/core';
import { AcademicContextService } from '../../core/academic/academic-context.service';

/**
 * Makes the host `<button>` unavailable while the selected academic year is
 * archived.
 *
 * It only ever *adds* state — Optimus' `p-disabled` look, `aria-disabled`, a
 * `tabindex` of -1 and a capture-phase click blocker. Writing the `disabled`
 * attribute here would be worse than useless: Angular runs directive host
 * bindings after template bindings, so removing it on a live year would undo the
 * button's own `[disabled]="saving()"` and quietly re-enable it.
 */
@Directive({
  selector: 'button[appDisableWhenArchived]',

  host: {
    '[class.p-disabled]': 'archived()',
    '[attr.aria-disabled]': "archived() ? 'true' : null",
    '[attr.tabindex]': 'archived() ? -1 : null',
  },
})
export class DisableWhenArchivedDirective {
  private readonly academic = inject(AcademicContextService);
  private readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  protected readonly archived = this.academic.isCurrentYearArchived;

  constructor() {
    // Capture phase, so this runs before the template's own `(click)` handler.
    const off = this.renderer.listen(
      this.element.nativeElement,
      'click',
      (event: Event) => {
        if (!this.archived()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true },
    );

    inject(DestroyRef).onDestroy(() => off());
  }
}
