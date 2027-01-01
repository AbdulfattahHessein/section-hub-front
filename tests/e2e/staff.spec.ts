import { expect, test } from '@playwright/test';
import { apiGet, gotoApp, storageState, waitForApp } from './support';

/**
 * The staff screens the review touches every day: the TA home, the gradebook, the attendance
 * sheet, and the administrator's user list.
 */

test.describe('TA screens', () => {
  test.use({ storageState: storageState('ta3') });

  const PAGES = [
    '/staff/sections',
    '/staff/sections/timetable',
    '/staff/curriculum',
    '/staff/grading/items',
    '/staff/attendance',
    '/staff/swaps',
  ];

  for (const path of PAGES) {
    test(`${path} opens for a TA`, async ({ page }) => {
      await gotoApp(page, path);
      await expect(page).not.toHaveURL(/\/login|\/no-access/);
      await waitForApp(page);
      // A rendered page has a real shell; an empty or failed one is a few dozen characters.
      expect((await page.locator('body').innerText()).trim().length).toBeGreaterThan(200);
    });
  }

  test('the attendance sheet of his own section downloads', async ({ page }) => {
    // The TA's own list is already scoped to the sections he teaches.
    const sections = await apiGet(page.context(), '/api/sections/?pageSize=200');
    const mine = (sections.body.data.items as any[])[0];
    expect(mine, 'the TA must teach at least one section').toBeTruthy();

    const pdf = await page.context().request.get(`/api/attendance/sections/${mine.id}/sheet.pdf`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toContain('pdf');
  });
});

test.describe('doctor screens', () => {
  test.use({ storageState: storageState('doctor') });

  test('the gradebook of his offering opens with rows', async ({ page }) => {
    // The doctor's own list is already scoped to the offerings he leads.
    const offerings = await apiGet(page.context(), '/api/offerings/?pageSize=200');
    const mine = (offerings.body.data as any[])[0];
    expect(mine, 'the doctor must lead at least one offering').toBeTruthy();

    const book = await apiGet(page.context(), `/api/gradebook/offerings/${mine.id}`);
    expect(book.status).toBe(200);
    expect(book.body.data.rows.length).toBeGreaterThan(0);
  });

  test('the grade audit page opens', async ({ page }) => {
    await page.goto('/staff/grading/audit');
    await expect(page.locator('body')).toContainText(/سجل|تغيير|درج/);
  });
});

test.describe('administrator screens', () => {
  test.use({ storageState: storageState('admin') });

  test('the user list carries the seeded accounts', async ({ page }) => {
    const users = await apiGet(page.context(), '/api/users/?pageSize=300');
    expect(users.status).toBe(200);
    const rows = users.body.data.items as { email: string }[];
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.some((u) => u.email === 'admin@sectionhub.local')).toBeTruthy();
  });

  test('the role list shows the four roles with their permission counts', async ({ page }) => {
    const roles = await apiGet(page.context(), '/api/roles/');
    const rows = roles.body.data as { name: string; permissionsCount: number }[];
    const byName = Object.fromEntries(rows.map((r) => [r.name, r.permissionsCount]));
    expect(rows).toHaveLength(4);
    expect(byName['Admin']).toBe(79);
    expect(byName['طالب']).toBe(5);
  });

  test('the users page renders', async ({ page }) => {
    await page.goto('/users');
    await expect(page.locator('body')).toContainText(/مستخدم|بريد/);
  });
});
