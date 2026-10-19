import { Component, OnInit, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '../../models/user.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

@Component({
  selector: 'app-user-roles-modal',

  imports: [TranslatePipe, ModalComponent],
  templateUrl: './user-roles-modal.component.html',
})
export class UserRolesModalComponent implements OnInit {
  readonly userName = input.required<string>();
  readonly roles = input.required<Role[]>();
  readonly selected = input<string[]>([]);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly saved = output<string[]>();

  protected readonly selectedRoles = signal<string[]>([]);

  ngOnInit() {
    this.selectedRoles.set([...this.selected()]);
  }

  toggleRole(name: string, checked: boolean) {
    this.selectedRoles.update((list) =>
      checked ? [...new Set([...list, name])] : list.filter((r) => r !== name),
    );
  }

  save() {
    if (this.selectedRoles().length === 0) return;
    this.saved.emit(this.selectedRoles());
  }
}
