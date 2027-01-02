import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionPanel,
} from '@openng/optimus-ui/accordion';
import { ConfirmationService, MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { Menu } from '@openng/optimus-ui/menu';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { CurriculumWeek, SectionNotice, WeekResource } from '../../models/curriculum.models';
import { ResourceType } from '../../../../shared/models/curriculum.enums';

@Component({
  selector: 'app-week-list',

  imports: [
    Accordion,
    AccordionPanel,
    AccordionHeader,
    AccordionContent,
    TranslatePipe,
    ButtonDirective,
    Tag,
    LocalizedDatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    Menu,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
  templateUrl: './week-list.component.html',
})
export class WeekListComponent {
  readonly weeks = input.required<CurriculumWeek[]>();
  /** Date range per week number, from the term's own start and end. */
  readonly weekDates = input<Record<number, string>>({});
  /** The week today falls in, so the list can say which one that is. */
  readonly currentWeek = input<number | null>(null);
  readonly notices = input.required<SectionNotice[]>();
  readonly expandedWeekId = input<string | null>(null);
  protected readonly P = AppPermissions;

  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);

  /** A reader who cannot write notices is a student: an empty panel says why it is empty. */
  protected readonly canWriteNotices = computed(() => this.auth.has(AppPermissions.noticesCreate));
  protected readonly pendingDeleteId = signal<string | null>(null);
  /** Unpublishing hides a week from students, so it asks once before it does it. */
  protected readonly pendingUnpublishId = signal<string | null>(null);
  /** An armed confirm that nobody completes must not stay armed. */
  private unpublishTimer: ReturnType<typeof setTimeout> | null = null;

  readonly toggled = output<string | null>();

  /** The accordion emits the raw panel value; weeks are keyed by id (string). */
  onValueChange(value: unknown) {
    this.toggled.emit(typeof value === 'string' ? value : null);
  }
  readonly editWeek = output<CurriculumWeek>();
  readonly publishToggled = output<CurriculumWeek>();
  readonly deleteWeek = output<CurriculumWeek>();
  readonly addResource = output<CurriculumWeek>();
  readonly editResource = output<{ week: CurriculumWeek; resource: WeekResource }>();
  readonly deleteResource = output<WeekResource>();
  readonly addNotice = output<CurriculumWeek>();
  readonly editNotice = output<SectionNotice>();
  readonly deleteNotice = output<SectionNotice>();

  resourceTypeKey(t: ResourceType) {
    switch (t) {
      case ResourceType.Pdf:
        return 'curriculum.pdf';
      case ResourceType.Slides:
        return 'curriculum.slides';
      case ResourceType.Video:
        return 'curriculum.video';
      case ResourceType.Link:
        return 'curriculum.link';
      case ResourceType.Other:
        return 'curriculum.other';
    }
  }

  visibilityKey(isPublic: boolean) {
    return isPublic ? 'curriculum.public' : 'curriculum.private';
  }

  weekNotices(weekId: string): SectionNotice[] {
    return this.notices().filter((n) => n.curriculumWeekId === weekId);
  }

  /** The row menu holds one item per row, so it is rebuilt each time it opens. */
  protected readonly weekMenuItems = signal<MenuItem[]>([]);

  openWeekMenu(row: CurriculumWeek) {
    this.weekMenuItems.set([
      row.isPublished
        ? {
            label: this.translate.instant('curriculum.unpublish'),
            icon: 'pi pi-eye-slash',
            command: () => this.confirmUnpublish(row),
          }
        : {
            label: this.translate.instant('curriculum.publish'),
            icon: 'pi pi-eye',
            command: () => this.publishToggled.emit(row),
          },
    ]);
  }

  /**
   * The header used to carry a full-width publish button, one stray tap away from the week
   * title. It is a menu item now, and unpublishing from it asks before it hides the week.
   */
  private confirmUnpublish(row: CurriculumWeek) {
    this.confirmation.confirm({
      header: this.translate.instant('curriculum.unpublishTitle'),
      message: this.translate.instant('curriculum.unpublishMessage'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('curriculum.unpublish'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.publishToggled.emit(row),
    });
  }

  /**
   * Publishing is one click; unpublishing asks once, because it takes the week away from
   * every student and nothing on the row says that is what the button will do.
   */
  requestPublish(row: CurriculumWeek) {
    if (!row.isPublished) {
      this.publishToggled.emit(row);
      return;
    }
    if (this.pendingUnpublishId() !== row.id) {
      this.pendingUnpublishId.set(row.id);
      this.armDisarmTimer();
      return;
    }
    this.disarmUnpublish();
    this.publishToggled.emit(row);
  }

  /** Put the confirm back the way it was: a second click later must not unpublish. */
  disarmUnpublish() {
    if (this.unpublishTimer) {
      clearTimeout(this.unpublishTimer);
      this.unpublishTimer = null;
    }
    this.pendingUnpublishId.set(null);
  }

  private armDisarmTimer() {
    if (this.unpublishTimer) clearTimeout(this.unpublishTimer);
    this.unpublishTimer = setTimeout(() => this.disarmUnpublish(), 6000);
  }

  requestDeleteWeek(row: CurriculumWeek) {
    this.confirmDelete(row.id, () => this.deleteWeek.emit(row));
  }

  requestDeleteResource(row: WeekResource) {
    this.confirmDelete(row.id, () => this.deleteResource.emit(row));
  }

  requestDeleteNotice(row: SectionNotice) {
    this.confirmDelete(row.id, () => this.deleteNotice.emit(row));
  }

  private confirmDelete(id: string, emit: () => void) {
    if (this.pendingDeleteId() !== id) {
      this.pendingDeleteId.set(id);
      return;
    }
    this.pendingDeleteId.set(null);
    emit();
  }
}
