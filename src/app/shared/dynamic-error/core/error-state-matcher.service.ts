import { Injectable } from '@angular/core';
import { AbstractControl, FormGroupDirective, NgForm } from '@angular/forms';

export interface ErrorStateMatcher {
  isErrorVisible(
    control: AbstractControl | null,
    form: FormGroupDirective | NgForm | null,
  ): boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ErrorStateMatcher implements ErrorStateMatcher {
  isErrorVisible(control: AbstractControl, form: FormGroupDirective | NgForm | null) {
    return Boolean(
      control.invalid &&
      (control.touched || control.dirty || (form && form.touched && form.submitted)),
    );
  }
}
