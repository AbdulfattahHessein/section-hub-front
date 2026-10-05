import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { Session } from '../../models/section.models';

export interface SubstituteFormValue {
  taId: string;
  changeReason: string;
}

@Component({
  selector: 'app-substitute-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './substitute-modal.component.html',
})
export class SubstituteModalComponent implements OnInit {
  readonly target = input.required<Session>();
  readonly tas = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<SubstituteFormValue>();

  readonly form = new FormGroup({
    taId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  ngOnInit(): void {
    this.form.reset({ taId: '', changeReason: '' });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ taId: v.taId, changeReason: v.changeReason.trim() });
  }
}
