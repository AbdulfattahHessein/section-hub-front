import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import {
  CurriculumWeek,
  ResourceType,
  SectionNotice,
  TargetAudience,
  WeekResource,
} from '../../models/curriculum.models';

@Component({
  selector: 'app-week-list',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './week-list.component.html',
})
export class WeekListComponent {
  readonly weeks = input.required<CurriculumWeek[]>();
  readonly notices = input.required<SectionNotice[]>();
  readonly expandedWeekId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly toggled = output<string>();
  readonly editWeek = output<CurriculumWeek>();
  readonly publishToggled = output<CurriculumWeek>();
  readonly deleteWeek = output<CurriculumWeek>();
  readonly addResource = output<CurriculumWeek>();
  readonly editResource = output<{ week: CurriculumWeek; resource: WeekResource }>();
  readonly deleteResource = output<WeekResource>();
  readonly addNotice = output<CurriculumWeek>();
  readonly editNotice = output<SectionNotice>();
  readonly deleteNotice = output<SectionNotice>();

  resourceTypeKey(t: ResourceType): string {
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

  audienceKey(a: TargetAudience): string {
    return a === TargetAudience.All ? 'curriculum.forAll' : 'curriculum.instructorsOnly';
  }

  weekNotices(weekId: string): SectionNotice[] {
    return this.notices().filter((n) => n.curriculumWeekId === weekId);
  }

  requestDeleteWeek(row: CurriculumWeek): void {
    this.confirmDelete(row.id, () => this.deleteWeek.emit(row));
  }

  requestDeleteResource(row: WeekResource): void {
    this.confirmDelete(row.id, () => this.deleteResource.emit(row));
  }

  requestDeleteNotice(row: SectionNotice): void {
    this.confirmDelete(row.id, () => this.deleteNotice.emit(row));
  }

  private confirmDelete(id: string, emit: () => void): void {
    if (this.pendingDeleteId() !== id) {
      this.pendingDeleteId.set(id);
      return;
    }
    this.pendingDeleteId.set(null);
    emit();
  }
}
