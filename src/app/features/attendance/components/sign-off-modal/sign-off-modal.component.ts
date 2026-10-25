import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';

/** Closing signs the sheet off; reopening asks why it has to move again. */
export type SignOffMode = 'close' | 'reopen';

/**
 * One dialog for both ends of the sign-off: the confirm is a single button, the
 * reopen needs a reason. They share the shell because the TA sees one of them
 * at a time, on the same screen.
 */
@Component({
  selector: 'app-sign-off-modal',
  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './sign-off-modal.component.html',
})
export class SignOffModalComponent {
  readonly mode = input.required<SignOffMode>();
  readonly saving = input(false);

  readonly closed = output<void>();
  /** The reason is null when closing — only a reopen has one. */
  readonly confirmed = output<string | null>();

  private readonly model = signal({ reason: '' });

  readonly form = form(
    this.model,
    (p) => {
      // The field is not rendered while closing, so it must not block that submit either.
      required(p.reason, { when: () => this.mode() === 'reopen' });
      maxLength(p.reason, 500);
    },
    {
      submission: {
        action: async () => {
          const reason = this.model().reason.trim();
          this.confirmed.emit(reason || null);
          return undefined;
        },
      },
    },
  );

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
