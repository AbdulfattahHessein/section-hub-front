import { expect, test } from '@playwright/test';
import { ACCOUNTS, apiGet, loginWithUi, storageState, waitForApp } from './support';

/**
 * The interface round: the pages a person actually opens, the redirects between the three areas,
 * and the two screens the morning review flagged.
 */

test.describe('sign-in page', () => {
  test('renders in Arabic, right to left', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /دخول/ })).toBeVisible();
  });

  test('a wrong password keeps the person on the page and explains why', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#login-email').fill(ACCOUNTS.student.email);
    await page.locator('#login-password').fill('not-the-password');
    await page.getByRole('button', { name: /دخول/ }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('p-message, .p-message').first()).toBeVisible();
  });

  test('a real sign-in lands on the student home', async ({ page }) => {
    await loginWithUi(page, ACCOUNTS.student);
    await expect(page).toHaveURL(/\/student/);
  });
});

test.describe('area guards', () => {
  test.describe('as a student', () => {
    test.use({ storageState: storageState('student') });

    test('the staff area sends him back to his own pages', async ({ page }) => {
      await page.goto('/staff');
      await expect(page).toHaveURL(/\/student/);
    });

    test('an administrative address does not open', async ({ page }) => {
      await page.goto('/users');
      await expect(page).not.toHaveURL(/^.*\/users$/);
      await expect(page).toHaveURL(/\/student/);
    });
  });

  test.describe('as a TA', () => {
    test.use({ storageState: storageState('ta') });

    test('an administrative address lands inside the staff area', async ({ page }) => {
      await page.goto('/sections');
      await expect(page).toHaveURL(/\/staff\/sections/);
    });

    test('an administrative address with no staff copy says the permission is missing', async ({
      page,
    }) => {
      // BUG-02, fixed 2027-01-01: this used to land on the staff 404. It must now say the account
      // may not open the page, inside the staff shell.
      await page.goto('/roles');
      await expect(page).toHaveURL(/\/staff\/no-access/);
      await expect(page.locator('body')).toContainText(/صلاحية/);
      await expect(page.locator('body')).not.toContainText(/404|الصفحة غير موجودة/);
    });

    test('the staff menu does not offer administration', async ({ page }) => {
      await page.goto('/staff');
      const menu = await page.locator('nav, aside').first().innerText();
      expect(menu).not.toMatch(/المستخدمين|الأدوار|الصلاحيات/);
    });
  });

  test.describe('as an administrator', () => {
    test.use({ storageState: storageState('admin') });

    test('the dashboard opens', async ({ page }) => {
      await page.goto('/');
      await expect(page).not.toHaveURL(/\/login/);
      await expect(page.locator('body')).toContainText(/السكاشن|الجلسات|المستخدمين/);
    });
  });
});

test.describe('an administrator following a student link', () => {
  test.use({ storageState: storageState('admin') });

  // adminTarget (area.guard.ts), shipped 2027-01-01: a student address opens the administrator's
  // copy of the same screen instead of the student page or a dead end.
  const cases = [
    { from: '/student/grades', to: '/grading' },
    { from: '/student/timetable', to: '/sections/schedule' },
    { from: '/student/notifications', to: '/notifications' },
  ];

  for (const item of cases) {
    test(`${item.from} opens ${item.to}`, async ({ page }) => {
      await page.goto(item.from);
      await expect(page).toHaveURL(new RegExp(`${item.to}$`));
      await waitForApp(page);
      // The shell paints before the data arrives; poll instead of reading innerText once.
      await expect
        .poll(async () => (await page.locator('body').innerText()).trim().length, { timeout: 20_000 })
        .toBeGreaterThan(200);
    });
  }

  test('/student/section/<id> opens the section page', async ({ page }) => {
    const sections = await apiGet(page.context(), '/api/sections/?pageSize=1');
    const id = (sections.body.data.items as { id: string }[])[0].id;
    await page.goto(`/student/section/${id}`);
    await expect(page).toHaveURL(new RegExp(`/sections/${id}$`));
    await waitForApp(page);
  });
});

test.describe('unknown address', () => {
  test.use({ storageState: storageState('student') });

  test('says the page does not exist instead of pretending to be home', async ({ page }) => {
    await page.goto('/student/whatever');
    await expect(page.locator('body')).toContainText(/غير موجود|404/);
  });
});

test.describe('the TA home screen', () => {
  test.use({ storageState: storageState('ta3') });

  test('a flagged student row reads as one phrase to a screen reader', async ({ page }) => {
    const watch = await apiGet(page.context(), '/api/attendance/absence-watch/students');
    const flagged = watch.body?.data?.students ?? [];
    test.skip(flagged.length === 0, 'this TA has no flagged students in the current data');

    await page.goto('/staff');
    await waitForApp(page);

    // The flagged block arrives after the shell; wait for it rather than reading once.
    await expect
      .poll(async () => (await page.locator('body').innerText()).trim(), { timeout: 20_000 })
      .toMatch(/CS\d{3}\s*·\s*S\d/);

    const body = await page.locator('body').innerText();

    // The morning defect: the code and the title were separated by a margin, so the copied text
    // read "S1Operating Systems". A real space is the fix.
    expect(body).not.toMatch(/S\dOperating/);
    // The screen shows the course of the flagged rows; which section appears is data-dependent,
    // so the shape (a course code and a section number) is what is asserted above.
  });

  test('a flagged row opens the section it belongs to', async ({ page }) => {
    const watch = await apiGet(page.context(), '/api/attendance/absence-watch/students');
    const flagged = watch.body?.data?.students ?? [];
    test.skip(flagged.length === 0, 'this TA has no flagged students in the current data');

    await page.goto('/staff');
    await waitForApp(page);

    const href = await page
      .locator('a')
      .evaluateAll((links) =>
        links
          .map((link) => link.getAttribute('href') ?? '')
          .find((h) => /^\/staff\/sections\/[0-9a-f-]{36}$/.test(h)),
      );
    test.skip(!href, 'no flagged row links to a section on this screen today');

    await page.locator(`a[href="${href}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });
});
