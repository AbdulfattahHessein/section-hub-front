import { KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-input-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './input-error.component.html',
  styleUrl: './input-error.component.scss',
  imports: [TranslatePipe, KeyValuePipe],
})
export class InputErrorComponent {
  @Input()
  errors: ValidationErrors | undefined | null = null;
}
