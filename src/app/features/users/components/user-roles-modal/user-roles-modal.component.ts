import { Component, OnInit, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '../../models/user.models';
import { roleKey } from '../../utils/user-display';

@Component({
  selector: 'app-user-roles-modal',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './user-roles-modal.component.html',
})
export class UserRolesModalComponent implements OnInit {
  readonly userName = input.required<string>();
  readonly roles = input.required<Role[]>();
  readonly selected = input<string[]>([]);
  readonly saving = input<boolean>(false);
  readonly rolesError = input<string | null>(null);

  readonly closed = output<void>();
  readonly saved = output<string[]>();

  protected readonly roleKey = roleKey;
  protected readonly selectedRoles = signal<string[]>([]);

  ngOnInit(): void {
    this.selectedRoles.set([...this.selected()]);
  }

  toggleRole(name: string, checked: boolean): void {
    this.selectedRoles.update((list) =>
      checked ? [...new Set([...list, name])] : list.filter((r) => r !== name),
    );
  }

  save(): void {
    if (this.selectedRoles().length === 0) return;
    this.saved.emit(this.selectedRoles());
  }
}
