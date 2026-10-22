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
  host: {
    // `[formField]` mirrors the validators onto the native control (`required`,
    // `email`, ...), so a third-party control (Optimus, Material...) may paint
    // itself invalid on the first render. This flag exposes the matcher's
    // verdict on the host, letting the theme keep the frame neutral until the
    // message is actually due (see styles.css).
    '[attr.data-error-visible]': 'isErrorVisible() ? "" : null',
  },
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
