import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { Offering } from '../../models/academic.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

@Component({
  selector: 'app-offering-score-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    ModalComponent,
  ],
  templateUrl: './offering-score-modal.component.html',
})
export class OfferingScoreModalComponent implements OnInit {
  readonly target = input.required<Offering>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly saved = output<number>();

  private readonly model = signal({ yearWorkMaxScore: 20 });

  readonly scoreForm = form(
    this.model,
    (p) => {
      required(p.yearWorkMaxScore);
      min(p.yearWorkMaxScore, 0.5);
      multipleOf(p.yearWorkMaxScore, 0.5);
    },
    {
      submission: {
        action: async (f) => {
          this.saved.emit(Number(f().value().yearWorkMaxScore));
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    this.model.set({ yearWorkMaxScore: this.target().yearWorkMaxScore });
  }
}
