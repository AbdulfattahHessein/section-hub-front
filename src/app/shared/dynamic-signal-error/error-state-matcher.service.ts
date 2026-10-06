import { Injectable } from '@angular/core';
import { FormField } from '@angular/forms/signals';

export interface ErrorStateMatcher {
  isErrorVisible(field: FormField<any>['state']): boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ErrorStateMatcher implements ErrorStateMatcher {
  // NOTE: `dirty` is intentionally NOT a trigger. Angular's date/time inputs
  // fire an internal validity check on render which marks the field dirty
  // without user interaction, so relying on `dirty` shows errors on open.
  // `submit()` marks fields touched, so post-submit errors still surface.
  isErrorVisible(control: FormField<any>['state']): boolean {
    return control().invalid() && (control().touched() || control().submitting());
  }
}
