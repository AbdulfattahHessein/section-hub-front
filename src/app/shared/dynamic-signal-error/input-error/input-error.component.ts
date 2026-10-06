import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-input-error',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './input-error.component.html',
  styleUrl: './input-error.component.css',
})
export class InputErrorComponent {
  errors = input<ValidationError[]>();
}
