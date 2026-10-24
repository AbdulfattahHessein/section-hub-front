import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Section } from '../../models/section.models';

/**
 * Per-section menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance, so no "active row" state is needed. Items
 * are disabled (not hidden) while the selected year is archived.
 */
@Component({
  selector: 'app-section-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './section-actions-menu.component.html',
})
export class SectionActionsMenuComponent {
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);
  private readonly academic = inject(AcademicContextService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly section = input.required<Section>();

  readonly edit = output<void>();
  readonly staff = output<void>();
  readonly delete = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const archived = this.academic.isCurrentYearArchived();
    const items: MenuItem[] = [];

    if (this.auth.has(AppPermissions.sectionsUpdate)) {
      items.push({
        label: this.translate.instant('common.edit'),
        icon: 'pi pi-pencil',
        disabled: archived,
        command: () => this.edit.emit(),
      });

      items.push({
        label: this.translate.instant('sections.staff'),
        icon: 'pi pi-users',
        disabled: archived,
        command: () => this.staff.emit(),
      });
    }

    if (this.auth.has(AppPermissions.sectionsDelete)) {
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
