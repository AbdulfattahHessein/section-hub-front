import { OverlayContainer } from '@angular/cdk/overlay';
import { Injectable, inject, DOCUMENT } from '@angular/core';

/**
 * CDK renders every overlay in one container appended to `<body>`. A modal
 * `<dialog>` (`showModal`) puts itself in the top layer and makes the rest of
 * the document inert, so that container — and every panel inside it — paints
 * behind the dialog and never receives a real click: a dropdown looked open but
 * the pointer landed on the dialog content underneath it.
 *
 * Keeping the container as a child of the open dialog puts the panel back in
 * the interactive subtree. The dialog fills the viewport from (0, 0), so the
 * coordinates CDK computes for a connected panel are unchanged. With no dialog
 * open the container goes back to `<body>` exactly as before.
 */
@Injectable()
export class DialogOverlayContainer extends OverlayContainer {
  private readonly document = inject(DOCUMENT);

  override getContainerElement(): HTMLElement {
    const container = super.getContainerElement();
    // Modals never nest; the last open dialog is the one on screen.
    const dialogs = this.document.querySelectorAll('dialog[open]');
    const parent = dialogs[dialogs.length - 1] ?? this.document.body;

    if (container.parentElement !== parent) {
      parent.appendChild(container);
    }

    return container;
  }
}
