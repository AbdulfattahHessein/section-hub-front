import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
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

// Native <select> values are strings; venueType is numeric and converted on submit.
interface VenueFormModel {
  name: string;
  venueType: string;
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
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './venue-form-modal.component.html',
})
export class VenueFormModalComponent implements OnInit {
  readonly editing = input<Venue | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<VenueFormValue>();

  protected readonly venueTypes = [VenueType.Lab, VenueType.LectureHall, VenueType.Classroom];

  private readonly model = signal<VenueFormModel>({
    name: '',
    venueType: String(VenueType.Lab),
    building: '',
    floor: '',
    capacity: 30,
    computersCount: null,
    hasProjector: false,
    hasInternet: true,
    notes: '',
  });

  readonly venueForm = form(
    this.model,
    (p) => {
      required(p.name);
      maxLength(p.name, 128);
      required(p.venueType);
      maxLength(p.building, 128);
      maxLength(p.floor, 32);
      required(p.capacity);
      min(p.capacity, 1);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            name: v.name,
            venueType: Number(v.venueType) as VenueType,
            building: v.building,
            floor: v.floor,
            capacity: Number(v.capacity),
            computersCount: v.computersCount,
            hasProjector: v.hasProjector,
            hasInternet: v.hasInternet,
            notes: v.notes,
          });
          return undefined;
        },
      },
    },
  );

  protected readonly isLabSelected = computed(
    () => Number(this.model().venueType) === VenueType.Lab,
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        name: editing.name,
        venueType: String(editing.venueType),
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
}
