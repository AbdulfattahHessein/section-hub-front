import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AcademicYear } from '../../models/academic.models';

/**
 * Per-year menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance, so no "active row" state is needed.
 */
@Component({
  selector: 'app-year-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './year-actions-menu.component.html',
})
export class YearActionsMenuComponent {
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly year = input.required<AcademicYear>();

  readonly edit = output<void>();
  readonly setActive = output<void>();
  readonly toggleArchive = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const year = this.year();
    const items: MenuItem[] = [];

    if (!this.auth.has(AppPermissions.yearsUpdate)) return items;

    items.push({
      label: this.translate.instant('common.edit'),
      icon: 'pi pi-pencil',
      command: () => this.edit.emit(),
    });

    if (!year.isActive && !year.isArchived) {
      items.push({
        label: this.translate.instant('academic.setActive'),
        icon: 'pi pi-check-circle',
        command: () => this.setActive.emit(),
      });
    }

    if (!year.isActive) {
      items.push({
        label: this.translate.instant(year.isArchived ? 'academic.unarchive' : 'academic.archive'),
        icon: year.isArchived ? 'pi pi-replay' : 'pi pi-inbox',
        command: () => this.toggleArchive.emit(),
      });
    }

    return items;
  });

  protected open(event: Event) {
    this.menu()?.toggle(event);
  }
}
