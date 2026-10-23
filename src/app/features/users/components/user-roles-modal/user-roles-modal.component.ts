import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Role } from '../../models/user.models';

@Component({
  selector: 'app-user-roles-modal',
  imports: [FormsModule, TranslatePipe, ButtonDirective, Checkbox, Dialog],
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

  protected toggleRole(name: string, checked: boolean) {
    this.selectedRoles.update((list) =>
      checked ? [...new Set([...list, name])] : list.filter((r) => r !== name),
    );
  }

  protected save() {
    if (this.selectedRoles().length === 0) return;
    this.saved.emit(this.selectedRoles());
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
