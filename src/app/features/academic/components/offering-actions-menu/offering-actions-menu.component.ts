import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Offering } from '../../models/academic.models';

/**
 * Per-offering menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance, so no "active row" state is needed. Items
 * are disabled (not hidden) while the selected year is archived.
 */
@Component({
  selector: 'app-offering-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './offering-actions-menu.component.html',
})
export class OfferingActionsMenuComponent {
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);
  private readonly academic = inject(AcademicContextService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly offering = input.required<Offering>();

  readonly editScore = output<void>();
  readonly edit = output<void>();
  readonly delete = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const archived = this.academic.isCurrentYearArchived();
    const items: MenuItem[] = [];

    if (this.auth.has(AppPermissions.offeringsUpdateScore)) {
      items.push({
        label: this.translate.instant('academic.editYearWork'),
        icon: 'pi pi-percentage',
        disabled: archived,
        command: () => this.editScore.emit(),
      });
    }

    if (this.auth.has(AppPermissions.offeringsUpdate)) {
      items.push({
        label: this.translate.instant('common.edit'),
        icon: 'pi pi-pencil',
        disabled: archived,
        command: () => this.edit.emit(),
      });
    }

    if (this.auth.has(AppPermissions.offeringsDelete)) {
      if (items.length) items.push({ separator: true });
      items.push({
        label: this.translate.instant('common.delete'),
        icon: 'pi pi-trash',
        styleClass: 'um-menu__danger',
        disabled: archived,
        command: () => this.delete.emit(),
      });
    }

    return items;
  });

  protected open(event: Event) {
    this.menu()?.toggle(event);
  }
}
