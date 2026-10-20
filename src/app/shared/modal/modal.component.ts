import {
  Component,
  DOCUMENT,
  ElementRef,
  afterNextRender,
  inject,
  output,
  viewChild,
} from '@angular/core';

let nextId = 0;

/**
 * Modal shell built on the platform's own `<dialog>`. `showModal()` is what
 * gives a panel the semantics the hand-rolled `div.modal-open` ones lacked:
 * the dialog role, an inert, scroll-locked background, a real focus trap,
 * Escape, and focus handed back to the trigger on close. Screens keep their own
 * `.modal-box` markup, projected unchanged, and keep owning the open state
 * (`@if`).
 */
@Component({
  selector: 'app-modal',
  template: `
    <dialog
      #dialog
      class="modal modal-open"
      (cancel)="onCancel($event)"
      (click)="onBackdropClick($event)"
    >
      <ng-content />
    </dialog>
  `,
  styles: `
    /* The UA draws a border around <dialog>; DaisyUI's .modal is a
       full-viewport surface, so it would only show as a hairline at the edges. */
    dialog {
      border: 0;
    }

    /* DaisyUI hides the native ::backdrop and paints the scrim on the dialog
       itself, so the dim has to be replaced there. Match the mobile sidebar
       overlay (.sidebar-overlay): slate-950/50 plus a 1px blur. */
    dialog.modal.modal-open {
      background-color: rgb(2 6 23 / 0.5);
      backdrop-filter: blur(1px);
    }
  `,
})
export class ModalComponent {
  /** Asks the screen to close; it owns the open state, so it unmounts. */
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly doc = inject(DOCUMENT);
  /** Where focus was before the modal opened, so it can go back there. */
  private previouslyFocused: HTMLElement | null = null;

  constructor() {
    afterNextRender(() => this.open());
  }

  ngOnDestroy() {
    const el = this.dialog().nativeElement;
    if (el.open) el.close();
    // Angular removes the host in the same turn, before the platform can hand
    // focus back to the trigger, so put it back explicitly.
    const target = this.previouslyFocused;
    if (target?.isConnected) target.focus();
  }

  protected onCancel(event: Event) {
    // The screen owns the open state (`@if`), so it decides when to unmount.
    event.preventDefault();
    this.closed.emit();
  }

  protected onBackdropClick(event: MouseEvent) {
    // A backdrop click is dispatched to the <dialog> itself; the box is a child.
    if (event.target === this.dialog().nativeElement) this.closed.emit();
  }

  private open() {
    const el = this.dialog().nativeElement;
    if (el.open) return;
    this.previouslyFocused = this.doc.activeElement as HTMLElement | null;
    this.nameFromHeading(el);
    el.showModal();
    // Chrome focuses the first scrollable container it finds (the box) rather
    // than the first field, so move focus to where a keyboard user expects it.
    el.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
    )?.focus();
  }

  /** <dialog> takes its accessible name from aria-labelledby, not its content. */
  private nameFromHeading(el: HTMLDialogElement) {
    const heading = el.querySelector<HTMLElement>('h1, h2, h3, h4');
    if (!heading) return;
    if (!heading.id) heading.id = `modal-title-${++nextId}`;
    el.setAttribute('aria-labelledby', heading.id);
  }
}
