import type { TagSeverity } from '../../../shared/utils/attendance-status';
import {
  SwapParticipantResponse,
  SwapProposalStatus,
  SwapRequestStatus,
} from '../models/swap.models';

/** Display map for a request: translation key under `swaps.statuses`. */
export function requestStatusKey(status: SwapRequestStatus): string {
  switch (status) {
    case SwapRequestStatus.Pending:
      return 'swaps.statuses.pending';
    case SwapRequestStatus.InProposal:
      return 'swaps.statuses.inProposal';
    case SwapRequestStatus.Fulfilled:
      return 'swaps.statuses.fulfilled';
    case SwapRequestStatus.Cancelled:
      return 'swaps.statuses.cancelled';
    case SwapRequestStatus.Rejected:
      return 'swaps.statuses.rejected';
    default:
      return 'swaps.statuses.expired';
  }
}

export function requestStatusSeverity(status: SwapRequestStatus): TagSeverity {
  switch (status) {
    case SwapRequestStatus.Pending:
      return 'info';
    case SwapRequestStatus.InProposal:
      return 'warn';
    case SwapRequestStatus.Fulfilled:
      return 'success';
    case SwapRequestStatus.Rejected:
      return 'danger';
    case SwapRequestStatus.Cancelled:
    case SwapRequestStatus.Expired:
      return 'secondary';
    default:
      return 'secondary';
  }
}

/** Display map for a proposal: translation key under `swaps.proposalStatuses`. */
export function proposalStatusKey(status: SwapProposalStatus): string {
  switch (status) {
    case SwapProposalStatus.AwaitingStudents:
      return 'swaps.proposalStatuses.awaitingStudents';
    case SwapProposalStatus.AwaitingAdmin:
      return 'swaps.proposalStatuses.awaitingAdmin';
    case SwapProposalStatus.Executed:
      return 'swaps.proposalStatuses.executed';
    case SwapProposalStatus.Rejected:
      return 'swaps.proposalStatuses.rejected';
    case SwapProposalStatus.Cancelled:
      return 'swaps.proposalStatuses.cancelled';
    default:
      return 'swaps.proposalStatuses.expired';
  }
}

export function proposalStatusSeverity(status: SwapProposalStatus): TagSeverity {
  switch (status) {
    case SwapProposalStatus.AwaitingStudents:
      return 'info';
    case SwapProposalStatus.AwaitingAdmin:
      return 'warn';
    case SwapProposalStatus.Executed:
      return 'success';
    case SwapProposalStatus.Rejected:
      return 'danger';
    default:
      return 'secondary';
  }
}

/** Display map for one participant's answer: key under `swaps.responses`. */
export function responseKey(response: SwapParticipantResponse): string {
  switch (response) {
    case SwapParticipantResponse.Confirmed:
      return 'swaps.responses.confirmed';
    case SwapParticipantResponse.Rejected:
      return 'swaps.responses.rejected';
    default:
      return 'swaps.responses.pending';
  }
}

export function responseSeverity(response: SwapParticipantResponse): TagSeverity {
  switch (response) {
    case SwapParticipantResponse.Confirmed:
      return 'success';
    case SwapParticipantResponse.Rejected:
      return 'danger';
    default:
      return 'secondary';
  }
}
