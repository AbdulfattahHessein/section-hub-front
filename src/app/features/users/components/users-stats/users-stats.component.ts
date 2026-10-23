import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { UserType } from '../../../../core/auth/user-type';
import { UserStats } from '../../models/user.models';

/**
 * Counter strip above the list. Status and type tiles double as filters, so the
 * page only has to say which one is on.
 */
@Component({
  selector: 'app-users-stats',
  imports: [TranslatePipe, Skeleton],
  templateUrl: './users-stats.component.html',
})
export class UsersStatsComponent {
  readonly stats = input<UserStats | null>(null);
  readonly loading = input(false);
  readonly activeStatus = input<boolean | null>(null);
  readonly activeType = input<UserType | null>(null);

  readonly selectStatus = output<boolean>();
  readonly selectType = output<UserType>();

  protected readonly UserType = UserType;

  protected share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }
}
