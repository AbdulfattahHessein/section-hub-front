import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Permission } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';

@Component({
  selector: 'app-permissions-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './permissions-list.component.html',
  styleUrl: './permissions-list.component.css',
})
export class PermissionsListComponent {
  private readonly api = inject(PermissionsService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Permission[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly filterResource = signal('');

  readonly resources = computed(() => [...new Set(this.items().map((p) => p.resource))].sort());

  readonly showModal = signal(false);
  readonly editing = signal<Permission | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = new FormGroup({
    displayName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(128)],
    }),
    resource: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
    action: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.search() || undefined, this.filterResource() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
        // Keep the resource filter valid after reload.
        if (this.filterResource() && !this.resources().includes(this.filterResource())) {
          this.filterResource.set('');
        }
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

  onFilterResource(value: string): void {
    this.filterResource.set(value);
    this.load();
  }

  openEdit(row: Permission): void {
    this.editing.set(row);
    this.form.reset({
      displayName: row.displayName,
      resource: row.resource,
      action: row.action,
    });
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    const target = this.editing();
    if (!target || this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.api.update(target.id, v.displayName.trim(), v.resource.trim(), v.action.trim()).subscribe({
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

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



