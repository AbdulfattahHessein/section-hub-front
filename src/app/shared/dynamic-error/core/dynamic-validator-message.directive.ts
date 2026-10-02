import {
  ComponentRef,
  DestroyRef,
  Directive,
  inject,
  input,
  OnInit,
  ViewContainerRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlContainer,
  FormGroupDirective,
  NgControl,
  TouchedChangeEvent,
} from '@angular/forms';
import { delay, EMPTY, filter, merge } from 'rxjs';
import { ContainerRef } from './container.directive';
import { ErrorStateMatcher } from './error-state-matcher.service';
import { InputErrorComponent } from './input-error/input-error.component';

@Directive({
  selector: `
    [formControl]:not([withoutValidationErrors]),
    [formControlName]:not([withoutValidationErrors]),
    [formGroup]:not([withoutValidationErrors]):not(form),
    [formGroupName]:not([withoutValidationErrors]),
    [formArrayName]:not([withoutValidationErrors]),
    [formArray]:not([withoutValidationErrors])
  `,
})
export class DynamicValidatorMessage implements OnInit {
  // NgControl handles leaf controls (formControl/formControlName),
  // ControlContainer handles group/array controls (formGroup/formGroupName/formArrayName).
  // optional: true is required so Angular returns null instead of throwing
  // when the token isn't found on this element.
  ngControl =
    inject(NgControl, { self: true, optional: true }) ?? inject(ControlContainer, { self: true });

  private readonly parentContainer = inject(ControlContainer, { optional: true });

  private readonly destroyRef = inject(DestroyRef);

  errorStateMatcher = input(inject(ErrorStateMatcher));

  readonly containerRef = input<ContainerRef>({
    container: inject(ViewContainerRef),
  });

  private errorComponentRef: ComponentRef<InputErrorComponent> | null = null;

  private get form(): FormGroupDirective | null {
    return this.parentContainer?.formDirective as FormGroupDirective | null;
  }

  get control() {
    if (!this.ngControl.control)
      throw Error(`No control model for ${this.ngControl.name} control...`);

    return this.ngControl.control;
  }

  get isErrorVisible() {
    return this.errorStateMatcher().isErrorVisible(this.control, this.form);
  }

  ngOnInit() {
    const submitEvent$ = this.form?.ngSubmit.asObservable() ?? EMPTY;

    // Only react to touch events when the control is still pristine.
    // Once the user edits the value, statusChanges takes over showing errors.
    const touchEvent$ = this.control.events.pipe(
      filter(
        (event) => event instanceof TouchedChangeEvent && event.touched && this.control.pristine,
      ),
    );

    // delay(0) ensures this runs after touchedChange events during a submit/reset
    // cycle, so isErrorVisible() reflects the final settled state.
    const statusChanges$ = this.control.statusChanges.pipe(delay(0));

    merge(statusChanges$, touchEvent$, submitEvent$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (this.isErrorVisible && this.errorComponentRef === null) {
          this.errorComponentRef =
            this.containerRef().container.createComponent(InputErrorComponent);
        }
        this.errorComponentRef?.setInput('errors', this.control.errors);
      });
  }
}
