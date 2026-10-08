import { Directive, computed, inject } from '@angular/core';
import { AcademicContextService } from '../../core/academic/academic-context.service';

/**
 * Disables the host `<button>` while the selected academic year is archived.
 * Attribute-based, so it coexists with existing `[disabled]` bindings
 * (e.g. `[disabled]="saving()"`): archived means disabled, period.
 */
@Directive({
  selector: 'button[appDisableWhenArchived]',
  standalone: true,
  host: {
    '[attr.disabled]': 'disabledAttr()',
  },
})
export class DisableWhenArchivedDirective {
  private readonly academic = inject(AcademicContextService);
  protected readonly disabledAttr = computed(() =>
    this.academic.isCurrentYearArchived() ? '' : null,
  );
}
