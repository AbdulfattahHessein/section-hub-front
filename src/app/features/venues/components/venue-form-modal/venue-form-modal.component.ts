import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Venue, VenueType } from '../../models/venue.models';

export interface VenueFormValue {
  name: string;
  venueType: VenueType;
  building: string;
  floor: string;
  capacity: number;
  computersCount: number | null;
  hasProjector: boolean;
  hasInternet: boolean;
  notes: string;
}

@Component({
  selector: 'app-venue-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './venue-form-modal.component.html',
})
export class VenueFormModalComponent implements OnInit {
  readonly editing = input<Venue | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<VenueFormValue>();

  protected readonly venueTypes = [VenueType.Lab, VenueType.LectureHall, VenueType.Classroom];

  readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(128)],
    }),
    venueType: new FormControl<VenueType>(VenueType.Lab, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    building: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(128)],
    }),
    floor: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(32)],
    }),
    capacity: new FormControl<number>(30, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    computersCount: new FormControl<number | null>(null),
    hasProjector: new FormControl<boolean>(false, { nonNullable: true }),
    hasInternet: new FormControl<boolean>(true, { nonNullable: true }),
    notes: new FormControl<string>('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        name: editing.name,
        venueType: editing.venueType,
        building: editing.building ?? '',
        floor: editing.floor ?? '',
        capacity: editing.capacity,
        computersCount: editing.labDetails?.computersCount ?? null,
        hasProjector: editing.labDetails?.hasProjector ?? false,
        hasInternet: editing.labDetails?.hasInternet ?? true,
        notes: editing.labDetails?.notes ?? '',
      });
    }
  }

  venueTypeKey(t: VenueType): string {
    return t === VenueType.Lab
      ? 'venues.lab'
      : t === VenueType.LectureHall
        ? 'venues.lectureHall'
        : 'venues.classroom';
  }

  get isLabSelected(): boolean {
    return this.form.controls.venueType.value === VenueType.Lab;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
