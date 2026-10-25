import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import {
  attendanceStatusSeverity,
  type TagSeverity,
} from '../../../../shared/utils/attendance-status';
import { ProfileAttendanceItem } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-history-table',

  imports: [TranslatePipe, TableModule, Tag, LocalizedDatePipe, AttendanceStatusPipe],
  templateUrl: './profile-history-table.component.html',
})
export class ProfileHistoryTableComponent {
  readonly rows = input.required<ProfileAttendanceItem[]>();

  protected statusSeverity(status: AttendanceStatus): TagSeverity {
    return attendanceStatusSeverity(status);
  }
}
