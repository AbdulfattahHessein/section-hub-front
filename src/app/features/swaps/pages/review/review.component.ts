import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import {
  SwapParticipantResponse,
  SwapProposalStatus,
  SwapQueueRow,
} from '../../models/swap.models';
import { SwapsService } from '../../services/swaps.service';
import {
  proposalStatusKey,
  proposalStatusSeverity,
  responseKey,
  responseSeverity,
} from '../../utils/swap-status';

/** The administrator queue: review a fully confirmed ring and approve or decline it. */
@Component({
  selector: 'app-swap-review',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Select,
    Skeleton,
    Tag,
    DisableWhenArchivedDirective,
    LocalizedDatePipe,
  ],
  templateUrl: './review.component.html',
})
export class ReviewComponent {
  private readonly api = inject(SwapsService);
  private readonly translate = inject(TranslateService);
  protected readonly ProposalStatus = SwapProposalStatus;
  protected readonly Response = SwapParticipantResponse;

  readonly rows = signal<SwapQueueRow[]>([]);
  readonly loading = signal(true);
  readonly busyId = signal<string | null>(null);
  readonly status = signal<number | null>(SwapProposalStatus.AwaitingAdmin);

  /** Labels are resolved with `instant`, so re-run when a language file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly statusOptions = computed(() => {
    this.langChanged();
    return [
      { value: null, key: 'swaps.allStatuses' },
      { value: SwapProposalStatus.AwaitingStudents, key: 'swaps.proposalStatuses.awaitingStudents' },
      { value: SwapProposalStatus.AwaitingAdmin, key: 'swaps.proposalStatuses.awaitingAdmin' },
      { value: SwapProposalStatus.Executed, key: 'swaps.proposalStatuses.executed' },
      { value: SwapProposalStatus.Rejected, key: 'swaps.proposalStatuses.rejected' },
      { value: SwapProposalStatus.Cancelled, key: 'swaps.proposalStatuses.cancelled' },
      { value: SwapProposalStatus.Expired, key: 'swaps.proposalStatuses.expired' },
    ].map((o) => ({ value: o.value, label: this.translate.instant(o.key) }));
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.queue(this.status() ?? undefined).subscribe({
      next: (page) => {
        this.rows.set(page.items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  filter(value: number | null) {
    this.status.set(value);
    this.load();
  }

  approve(id: string) {
    if (this.busyId()) return;
    this.busyId.set(id);
    this.api.approve(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.load();
      },
      error: () => this.busyId.set(null),
    });
  }

  decline(id: string) {
    if (this.busyId()) return;
    this.busyId.set(id);
    this.api.decline(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.load();
      },
      error: () => this.busyId.set(null),
    });
  }

  statusKey(status: SwapProposalStatus) {
    return proposalStatusKey(status);
  }

  statusSeverity(status: SwapProposalStatus) {
    return proposalStatusSeverity(status);
  }

  responseKey(response: SwapParticipantResponse) {
    return responseKey(response);
  }

  responseSeverity(response: SwapParticipantResponse) {
    return responseSeverity(response);
  }
}
