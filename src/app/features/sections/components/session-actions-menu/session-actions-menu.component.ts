import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Session } from '../../models/section.models';

/**
 * Per-session menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance. The makeup entry only appears while the
 * session can still host one, and items are disabled (not hidden) while the
 * selected year is archived.
 */
@Component({
  selector: 'app-session-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './session-actions-menu.component.html',
})
export class SessionActionsMenuComponent {
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);
  private readonly academic = inject(AcademicContextService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly session = input.required<Session>();
  readonly canMakeup = input(false);

  readonly reschedule = output<void>();
  readonly substitute = output<void>();
  readonly makeup = output<void>();
  readonly delete = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const archived = this.academic.isCurrentYearArchived();
    const items: MenuItem[] = [];

    if (this.auth.has(AppPermissions.sessionsUpdate)) {
      items.push({
        label: this.translate.instant('sections.reschedule'),
        icon: 'pi pi-calendar',
        disabled: archived,
        command: () => this.reschedule.emit(),
      });

      items.push({
        label: this.translate.instant('sections.substitute'),
        icon: 'pi pi-user-edit',
        disabled: archived,
        command: () => this.substitute.emit(),
      });

      if (this.canMakeup()) {
        items.push({
          label: this.translate.instant('sections.makeup'),
          icon: 'pi pi-replay',
          disabled: archived,
          command: () => this.makeup.emit(),
        });
      }
    }

    if (this.auth.has(AppPermissions.sessionsDelete)) {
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
