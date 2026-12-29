import { Component, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import {
  SwapParticipantResponse,
  SwapProposalRow,
  SwapProposalStatus,
} from '../../models/swap.models';
import { SwapsService } from '../../services/swaps.service';
import {
  proposalStatusKey,
  proposalStatusSeverity,
  responseKey,
  responseSeverity,
} from '../../utils/swap-status';

/** Proposals the student takes part in: read the ring, then confirm or reject. */
@Component({
  selector: 'app-my-proposals',

  imports: [LoadingPanelComponent, 
    TranslatePipe,
    ButtonDirective,
    Skeleton,
    Tag,
    DisableWhenArchivedDirective,
    LocalizedDatePipe,
  ],
  templateUrl: './my-proposals.component.html',
})
export class MyProposalsComponent {
  private readonly api = inject(SwapsService);
  protected readonly ProposalStatus = SwapProposalStatus;
  protected readonly Response = SwapParticipantResponse;

  readonly proposals = signal<SwapProposalRow[]>([]);
  readonly loading = signal(true);
  readonly busyId = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.myProposals().subscribe({
      next: (rows) => {
        this.proposals.set(rows);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  confirm(id: string) {
    if (this.busyId()) return;
    this.busyId.set(id);
    this.api.confirm(id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.load();
      },
      error: () => this.busyId.set(null),
    });
  }

  reject(id: string) {
    if (this.busyId()) return;
    this.busyId.set(id);
    this.api.reject(id).subscribe({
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
