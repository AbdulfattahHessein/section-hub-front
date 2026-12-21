import { describe, expect, it } from 'vitest';
import {
  SwapParticipantResponse,
  SwapProposalStatus,
  SwapRequestStatus,
} from '../models/swap.models';
import {
  proposalStatusKey,
  proposalStatusSeverity,
  requestStatusKey,
  requestStatusSeverity,
  responseKey,
  responseSeverity,
} from './swap-status';

/**
 * Every enum member has a label and a tone: a missing case renders as an empty
 * tag, which looks like a bug on a status column.
 */
describe('swap status maps', () => {
  it('labels every request status', () => {
    const statuses = Object.values(SwapRequestStatus).filter(
      (v): v is SwapRequestStatus => typeof v === 'number',
    );

    for (const status of statuses) {
      expect(requestStatusKey(status)).toMatch(/^swaps\.statuses\./);
      expect(requestStatusSeverity(status)).toBeTruthy();
    }
  });

  it('labels every proposal status', () => {
    const statuses = Object.values(SwapProposalStatus).filter(
      (v): v is SwapProposalStatus => typeof v === 'number',
    );

    for (const status of statuses) {
      expect(proposalStatusKey(status)).toMatch(/^swaps\.proposalStatuses\./);
      expect(proposalStatusSeverity(status)).toBeTruthy();
    }
  });

  it('labels every response', () => {
    const responses = Object.values(SwapParticipantResponse).filter(
      (v): v is SwapParticipantResponse => typeof v === 'number',
    );

    for (const response of responses) {
      expect(responseKey(response)).toMatch(/^swaps\.responses\./);
      expect(responseSeverity(response)).toBeTruthy();
    }
  });

  it('distinguishes an executed proposal from a cancelled one', () => {
    expect(proposalStatusSeverity(SwapProposalStatus.Executed)).toBe('success');
    expect(proposalStatusSeverity(SwapProposalStatus.Cancelled)).toBe('secondary');
  });
});
