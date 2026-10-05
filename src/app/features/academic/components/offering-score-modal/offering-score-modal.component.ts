import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Offering } from '../../models/academic.models';

@Component({
  selector: 'app-offering-score-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './offering-score-modal.component.html',
})
export class OfferingScoreModalComponent implements OnInit {
  readonly target = input.required<Offering>();
  readonly saving = input<boolean>(false);
  readonly scoreError = input<string | null>(null);

  readonly closed = output<void>();
  readonly saved = output<number>();

  readonly form = new FormGroup({
    yearWorkMaxScore: new FormControl<number>(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  ngOnInit(): void {
    this.form.reset({ yearWorkMaxScore: this.target().yearWorkMaxScore });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saved.emit(Number(this.form.getRawValue().yearWorkMaxScore));
  }
}
