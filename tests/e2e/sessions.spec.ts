import { expect, test } from '@playwright/test';
import { apiGet, storageState } from './support';

/**
 * The pending-approval filter and the administrator's card that links to it.
 *
 * The card says how many sessions are waiting for approval; the filter is the list behind it. If
 * the two ever disagree, an administrator clicks a card that promises 17 and lands on a list that
 * shows something else.
 */

test.describe('pending approval, as an administrator', () => {
  test.use({ storageState: storageState('admin') });

  test('the filter returns what the dashboard card promises', async ({ page }) => {
    const dashboard = await apiGet(page.context(), '/api/dashboard/staff');
    expect(dashboard.status).toBe(200);
    const card = dashboard.body.data;

    const list = await apiGet(page.context(), '/api/sessions/?pendingApproval=true&pageSize=200');
    expect(list.status).toBe(200);
    const rows = (list.body.data.items ?? list.body.data) as { id: string }[];

    expect(rows).toHaveLength(card.pendingAttendanceCount);

    // The card carries a short preview, oldest first, and it is a prefix of the list. The API
    // sends six while the screen draws five, so the prefix is the contract, not the length.
    const preview = (card.pendingAttendanceSessions ?? []) as { id: string }[];
    expect(preview.length).toBeGreaterThan(0);
    expect(preview.length).toBeLessThanOrEqual(6);
    expect(rows.slice(0, preview.length).map((r) => r.id)).toEqual(preview.map((s) => s.id));
  });

  test('every pending session is really pending', async ({ page }) => {
    const list = await apiGet(page.context(), '/api/sessions/?pendingApproval=true&pageSize=200');
    const rows = (list.body.data.items ?? list.body.data) as { attendanceState?: string }[];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.attendanceState).toBe('pending');
  });
});

test.describe('pending approval, as a TA', () => {
  test.use({ storageState: storageState('ta3') });

  test('the filter carries his sections only', async ({ page }) => {
    const own = await apiGet(page.context(), '/api/sections/?pageSize=200');
    const mySections = new Set((own.body.data.items as { id: string }[]).map((s) => s.id));
    expect(mySections.size).toBeGreaterThan(0);

    const list = await apiGet(page.context(), '/api/sessions/?pendingApproval=true&pageSize=200');
    expect(list.status).toBe(200);
    const rows = (list.body.data.items ?? list.body.data) as { sectionId: string }[];

    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(mySections.has(row.sectionId), `section ${row.sectionId}`).toBeTruthy();
    }
  });
});
