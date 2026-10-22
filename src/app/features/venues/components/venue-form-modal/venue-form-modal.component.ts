import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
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

/**
 * Create/edit dialog. Optimus' dialog owns the mask, focus trap and Escape
 * handling; the page decides when it exists (`@if`).
 */
@Component({
  selector: 'app-venue-form-modal',
  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Checkbox,
    Dialog,
    InputText,
    Select,
    Textarea,
    DynamicValidatorMessage,
  ],
  templateUrl: './venue-form-modal.component.html',
  styleUrl: './venue-form-modal.component.css',
})
export class VenueFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly editing = input<Venue | null>(null);
  /** Value used to pre-fill a *create* dialog (the duplicate action). */
  readonly prefill = input<Venue | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<VenueFormValue>();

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
          const value = this.model();
          this.submitted.emit({
            name: value.name,
            venueType: value.venueType,
            building: value.building,
            floor: value.floor,
            capacity: Number(value.capacity),
            computersCount: value.computersCount,
            hasProjector: value.hasProjector,
            hasInternet: value.hasInternet,
            notes: value.notes,
          });
          return undefined;
        },
      },
    },
  );

  protected readonly isLabSelected = computed(() => this.model().venueType === VenueType.Lab);

  /** Optimus' select/checkbox/textarea are bound to plain values, not fields. */
  protected readonly venueType = computed(() => this.model().venueType);
  protected readonly hasProjector = computed(() => this.model().hasProjector);
  protected readonly hasInternet = computed(() => this.model().hasInternet);
  protected readonly notes = computed(() => this.model().notes);

  protected readonly typeOptions = computed(() => {
    this.langChanged();
    return [
      { label: this.translate.instant('venues.lab'), value: VenueType.Lab },
      { label: this.translate.instant('venues.lectureHall'), value: VenueType.LectureHall },
      { label: this.translate.instant('venues.classroom'), value: VenueType.Classroom },
    ];
  });

  ngOnInit() {
    const source = this.prefill() ?? this.editing();
    if (!source) return;

    this.model.set({
      name: source.name,
      venueType: source.venueType,
      building: source.building ?? '',
      floor: source.floor ?? '',
      capacity: source.capacity,
      computersCount: source.labDetails?.computersCount ?? null,
      hasProjector: source.labDetails?.hasProjector ?? false,
      hasInternet: source.labDetails?.hasInternet ?? true,
      notes: source.labDetails?.notes ?? '',
    });
  }

  protected setType(type: VenueType) {
    if (type === this.model().venueType) return;
    this.model.update((current) => ({ ...current, venueType: type }));
  }

  /** Binary checkboxes carry no validators, so they can skip the form tree. */
  protected setProjector(value: boolean) {
    this.model.update((current) => ({ ...current, hasProjector: !!value }));
  }

  protected setInternet(value: boolean) {
    this.model.update((current) => ({ ...current, hasInternet: !!value }));
  }

  protected setNotes(value: string) {
    this.model.update((current) => ({ ...current, notes: value ?? '' }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
