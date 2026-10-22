import { Component, computed, inject, input, model, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Venue, VenueType } from '../../models/venue.models';

/**
 * Venue list in its table form: multi-select, expandable details and a per-row
 * menu. Optimus' table owns the selection and expansion internals, so this
 * component only describes columns and rows.
 */
@Component({
  selector: 'app-venue-table',
  imports: [TranslatePipe, ButtonDirective, Menu, TableModule, Tag],
  templateUrl: './venue-table.component.html',
  styleUrl: './venue-table.component.css',
})
export class VenueTableComponent {
  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly rowMenu = viewChild<Menu>('rowMenu');
  private readonly activeRow = signal<Venue | null>(null);

  readonly venues = input.required<Venue[]>();
  readonly loading = input(false);

  /** Rows ticked in the table; the page owns bulk actions. */
  readonly selection = model<Venue[]>([]);

  readonly edit = output<Venue>();
  readonly duplicate = output<Venue>();
  readonly delete = output<Venue>();
  readonly deleteMany = output<Venue[]>();

  /** Ids of the rows whose detail panel is open. */
  protected readonly expandedKeys = signal<ReadonlySet<string>>(new Set());

  protected readonly canUpdate = computed(() => this.auth.has(AppPermissions.venuesUpdate));
  protected readonly canDelete = computed(() => this.auth.has(AppPermissions.venuesDelete));

  /** Bars are relative to the widest venue on this page, so they stay readable. */
  private readonly widestCapacity = computed(() =>
    Math.max(1, ...this.venues().map((venue) => venue.capacity)),
  );

  protected readonly menuItems = computed<MenuItem[]>(() => {
    this.langChanged();
    const row = this.activeRow();
    const items: MenuItem[] = [];

    if (this.canUpdate()) {
      items.push({
        label: this.translate.instant('common.edit'),
        icon: 'pi pi-pencil',
        command: () => row && this.edit.emit(row),
      });
      items.push({
        label: this.translate.instant('venues.duplicate'),
        icon: 'pi pi-copy',
        command: () => row && this.duplicate.emit(row),
      });
    }

    if (this.canDelete()) {
      if (items.length) items.push({ separator: true });
      items.push({
        label: this.translate.instant('common.delete'),
        icon: 'pi pi-trash',
        styleClass: 'vt-menu__danger',
        command: () => row && this.delete.emit(row),
      });
    }

    return items;
  });

  protected venueTypeKey(type: VenueType) {
    return type === VenueType.Lab
      ? 'venues.lab'
      : type === VenueType.LectureHall
        ? 'venues.lectureHall'
        : 'venues.classroom';
  }

  protected typeIcon(type: VenueType) {
    return type === VenueType.Lab
      ? 'pi pi-desktop'
      : type === VenueType.LectureHall
        ? 'pi pi-building-columns'
        : 'pi pi-users';
  }

  /** Optimus severities: labs blue, halls amber, classrooms green. */
  protected typeSeverity(type: VenueType) {
    return type === VenueType.Lab
      ? 'info'
      : type === VenueType.LectureHall
        ? 'warn'
        : 'success';
  }

  protected hasLabInfo(row: Venue) {
    const details = row.labDetails;
    return !!details && (details.computersCount != null || details.hasProjector || details.hasInternet);
  }

  protected capacityPercent(row: Venue) {
    return Math.round((row.capacity / this.widestCapacity()) * 100);
  }

  protected isExpanded(row: Venue) {
    return this.expandedKeys().has(row.id);
  }

  /** Rows authored in the template do not get Optimus' selected class. */
  protected isSelected(row: Venue) {
    return this.selection().some((picked) => picked.id === row.id);
  }

  /** The table owns the expansion; we only mirror it for the chevron. */
  protected setExpanded(id: string, open: boolean) {
    this.expandedKeys.update((keys) => {
      const next = new Set(keys);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected openMenu(event: Event, row: Venue) {
    this.activeRow.set(row);
    this.rowMenu()?.toggle(event);
  }
}
