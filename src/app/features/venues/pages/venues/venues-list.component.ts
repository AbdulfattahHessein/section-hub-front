import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Venue, VenueType } from '../../models/venue.models';
import { VenuesService } from '../../services/venues.service';

@Component({
  selector: 'app-venues-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './venues-list.component.html',
  styleUrl: './venues-list.component.css',
})
export class VenuesListComponent {
  private readonly api = inject(VenuesService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly venueTypes = [VenueType.Lab, VenueType.LectureHall, VenueType.Classroom];

  readonly items = signal<Venue[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly filterType = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Venue | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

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

  constructor() {
    this.load();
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

  hasLabInfo(row: Venue): boolean {
    const d = row.labDetails;
    return !!d && (d.computersCount != null || d.hasProjector || d.hasInternet || !!d.notes);
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        venueType: this.filterType() ? (Number(this.filterType()) as VenueType) : undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(this.msg(err));
          this.loading.set(false);
        },
      });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  onFilterType(value: string): void {
    this.filterType.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({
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
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Venue): void {
    this.editing.set(row);
    this.form.reset({
      name: row.name,
      venueType: row.venueType,
      building: row.building ?? '',
      floor: row.floor ?? '',
      capacity: row.capacity,
      computersCount: row.labDetails?.computersCount ?? null,
      hasProjector: row.labDetails?.hasProjector ?? false,
      hasInternet: row.labDetails?.hasInternet ?? true,
      notes: row.labDetails?.notes ?? '',
    });
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload = {
      name: v.name.trim(),
      venueType: v.venueType,
      building: v.building.trim() || null,
      floor: v.floor.trim() || null,
      capacity: Number(v.capacity),
      labDetails:
        v.venueType === VenueType.Lab
          ? {
              computersCount: v.computersCount === null ? null : Number(v.computersCount),
              hasProjector: v.hasProjector,
              hasInternet: v.hasInternet,
              notes: v.notes.trim() || null,
            }
          : null,
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Venue): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



