import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Venue, VenueType } from '../../models/venue.models';

/**
 * Phone/tablet presentation of the venue list. Same data and actions as the
 * table, laid out as cards instead of columns.
 */
@Component({
  selector: 'app-venue-cards',
  imports: [Card, TranslatePipe, ButtonDirective, Menu, Tag],
  templateUrl: './venue-cards.component.html',
})
export class VenueCardsComponent {
  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly rowMenu = viewChild<Menu>('rowMenu');
  private readonly activeRow = signal<Venue | null>(null);

  readonly venues = input.required<Venue[]>();

  readonly edit = output<Venue>();
  readonly duplicate = output<Venue>();
  readonly delete = output<Venue>();

  private readonly canUpdate = computed(() => this.auth.has(AppPermissions.venuesUpdate));
  private readonly canDelete = computed(() => this.auth.has(AppPermissions.venuesDelete));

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

  protected typeSeverity(type: VenueType) {
    return type === VenueType.Lab ? 'info' : type === VenueType.LectureHall ? 'warn' : 'success';
  }

  protected hasLabInfo(row: Venue) {
    const details = row.labDetails;
    return (
      !!details && (details.computersCount != null || details.hasProjector || details.hasInternet)
    );
  }

  protected capacityPercent(row: Venue) {
    return Math.round((row.capacity / this.widestCapacity()) * 100);
  }

  protected openMenu(event: Event, row: Venue) {
    this.activeRow.set(row);
    this.rowMenu()?.toggle(event);
  }
}
