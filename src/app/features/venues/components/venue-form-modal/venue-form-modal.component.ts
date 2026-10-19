import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { Venue, VenueType } from '../../models/venue.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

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

interface VenueFormModel {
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

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './venue-form-modal.component.html',
})
export class VenueFormModalComponent implements OnInit {
  readonly editing = input<Venue | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<VenueFormValue>();

  protected readonly venueTypeOptions: readonly SelectOption<VenueType>[] = [
    { value: VenueType.Lab, label: 'Lab', labelKey: 'venues.lab' },
    { value: VenueType.LectureHall, label: 'Lecture hall', labelKey: 'venues.lectureHall' },
    { value: VenueType.Classroom, label: 'Classroom', labelKey: 'venues.classroom' },
  ];

  private readonly model = signal<VenueFormModel>({
    name: '',
    venueType: VenueType.Lab,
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
            venueType: v.venueType,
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

  protected readonly isLabSelected = computed(() => this.model().venueType === VenueType.Lab);

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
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
}
