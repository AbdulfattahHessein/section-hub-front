import { expect, test } from '@playwright/test';
import { apiGet, gotoApp, storageState, waitForApp } from './support';

/**
 * The student's own screens, as the person uses them: every page opens, every page shows his own
 * data, and a section he does not sit in is not reachable by address.
 */

test.use({ storageState: storageState('student') });

const PAGES = [
  '/student',
  '/student/timetable',
  '/student/content',
  '/student/grades',
  '/student/notifications',
  '/student/swaps',
];

for (const path of PAGES) {
  test(`${path} opens with real content`, async ({ page }) => {
    await gotoApp(page, path);
    await expect(page).not.toHaveURL(/\/login/);
    await waitForApp(page);
    // A rendered page has a real shell; an empty or failed one is a few dozen characters.
    expect((await page.locator('body').innerText()).trim().length).toBeGreaterThan(200);
  });
}

test('his own section page opens', async ({ page }) => {
  const mine = await apiGet(page.context(), '/api/me/sections');
  const first = (mine.body.data as { sectionId: string }[])[0];
  await page.goto(`/student/section/${first.sectionId}`);
  await expect(page.locator('body')).not.toContainText(/غير موجود|404/);
  await expect(page.locator('body')).toContainText(/حضور|غياب|جلسة/);
});

test('a section he does not sit in is not a page', async ({ page }) => {
  const admin = await page.context().browser()!.newContext({ storageState: storageState('admin') });
  const sections = await apiGet(admin, '/api/sections/?pageSize=200');
  const mine = await apiGet(page.context(), '/api/me/sections');
  const myIds = new Set<string>((mine.body.data as { sectionId: string }[]).map((s) => s.sectionId));
  const foreign = (sections.body.data.items as { id: string }[]).find((s) => !myIds.has(s.id));

  await page.goto(`/student/section/${foreign!.id}`);
  await expect(page.locator('body')).toContainText(/غير متاح|غير موجود|404/);

  await admin.close();
});

test('the student menu offers study pages only', async ({ page }) => {
  await page.goto('/student');
  // No link on the student pages may point into the staff or administrator area.
  const staffLinks = await page.locator('a[href^="/staff"], a[href^="/users"], a[href^="/roles"]').count();
  expect(staffLinks).toBe(0);
});
