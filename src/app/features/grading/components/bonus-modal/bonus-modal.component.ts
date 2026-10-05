import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { GradebookRow } from '../../models/grading.models';

export interface BonusFormValue {
  points: number;
  reason: string;
}

@Component({
  selector: 'app-bonus-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './bonus-modal.component.html',
})
export class BonusModalComponent implements OnInit {
  readonly target = input.required<GradebookRow>();
  readonly saving = input<boolean>(false);
  readonly bonusError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<BonusFormValue>();

  readonly form = new FormGroup({
    points: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  ngOnInit(): void {
    this.form.reset({ points: 1, reason: '' });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ points: Number(v.points), reason: v.reason.trim() });
  }
}
