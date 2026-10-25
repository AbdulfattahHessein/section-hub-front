import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';

/**
 * "Excused" is the one status that carries a reason, so it gets its own dialog
 * instead of a field opening under the row. The page stages the mark once the
 * reason comes back; closing the dialog stages nothing.
 */
@Component({
  selector: 'app-excuse-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './excuse-modal.component.html',
})
export class ExcuseModalComponent implements OnInit {
  readonly studentName = input<string>('');
  readonly reason = input<string | null>(null);

  readonly closed = output<void>();
  readonly confirmed = output<string>();

  private readonly model = signal({ reason: '' });

  readonly form = form(
    this.model,
    (p) => {
      required(p.reason);
      maxLength(p.reason, 500);
    },
    {
      submission: {
        action: async () => {
          const reason = this.model().reason.trim();
          if (!reason) return undefined;
          this.confirmed.emit(reason);
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    this.model.set({ reason: this.reason() ?? '' });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
