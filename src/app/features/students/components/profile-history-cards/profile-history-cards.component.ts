import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import {
  attendanceStatusSeverity,
  type TagSeverity,
} from '../../../../shared/utils/attendance-status';
import { ProfileAttendanceItem } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-history-cards',

  imports: [Card, Avatar, TranslatePipe, Tag, LocalizedDatePipe, AttendanceStatusPipe],
  templateUrl: './profile-history-cards.component.html',
})
export class ProfileHistoryCardsComponent {
  readonly rows = input.required<ProfileAttendanceItem[]>();

  protected statusSeverity(status: AttendanceStatus): TagSeverity {
    return attendanceStatusSeverity(status);
  }
}
