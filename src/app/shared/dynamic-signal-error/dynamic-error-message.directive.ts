import {
  ComponentRef,
  computed,
  Directive,
  effect,
  inject,
  input,
  ViewContainerRef,
} from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { ErrorStateMatcher } from './error-state-matcher.service';
import { InputErrorComponent } from './input-error/input-error.component';

@Directive({
  selector: '[formField]:not([withoutValidationErrors])',
})
export class DynamicValidatorMessage {
  container = input(inject(ViewContainerRef));
  errorStateMatcher = input(inject(ErrorStateMatcher));

  private formField = inject(FormField, { self: true });

  private control = this.formField.state;

  private errorComponentRef: ComponentRef<InputErrorComponent> | null = null;

  private isErrorVisible = computed(() => this.errorStateMatcher().isErrorVisible(this.control));

  effectRef = effect(() => {
    if (this.isErrorVisible()) {
      if (this.errorComponentRef === null) {
        this.errorComponentRef = this.container().createComponent(InputErrorComponent);
      }
      this.errorComponentRef.setInput('errors', this.control().errors());
    } else {
      this.errorComponentRef?.destroy();
      this.errorComponentRef = null;
    }
  });
}
