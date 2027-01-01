import { expect, test } from '@playwright/test';
import { ACCOUNTS, apiGet, listSections, storageState } from './support';

/**
 * The permission matrix, asserted where it is enforced: the API. Every case here is a negative
 * case with a positive twin, so a change that breaks scoping fails loudly instead of silently
 * opening a door.
 */

test.describe('role matrix', () => {
  // The administrator gained users:delete with the soft-delete path (2027-01-01): 79.
  const expected: Record<string, number> = { admin: 79, doctor: 38, ta: 30, student: 5 };

  for (const role of Object.keys(expected) as (keyof typeof expected)[]) {
    test.describe(`as ${role}`, () => {
      test.use({ storageState: storageState(role as any) });

      test(`holds ${expected[role]} permissions`, async ({ page }) => {
        const { status, body } = await apiGet(page.context(), '/api/permissions/mine');
        expect(status).toBe(200);
        expect(body.data ?? body).toHaveLength(expected[role]);
      });
    });
  }
});

test.describe('a student reaches nothing staff-owned', () => {
  test.use({ storageState: storageState('student') });

  const staffOnly = [
    '/api/users/?pageSize=5',
    '/api/roles/',
    '/api/permissions/',
    '/api/sections/?pageSize=5',
    '/api/sessions/?pageSize=5',
    '/api/assessment-items/',
    '/api/gradebook/audit/',
    '/api/venues/',
    '/api/dashboard/staff',
  ];

  for (const path of staffOnly) {
    test(`GET ${path} is refused`, async ({ page }) => {
      const { status } = await apiGet(page.context(), path);
      expect(status).toBe(403);
    });
  }
});

test.describe('the student surface is guarded by account type, not permission', () => {
  const studentSurface = [
    '/api/me/dashboard',
    '/api/me/agenda',
    '/api/me/notices',
    '/api/me/timetable',
    '/api/me/attendance',
    '/api/me/sections',
    '/api/me/grades',
    '/api/me/week-content',
  ];

  for (const role of ['admin', 'doctor', 'ta'] as const) {
    test.describe(`as ${role}`, () => {
      test.use({ storageState: storageState(role) });

      for (const path of studentSurface) {
        test(`GET ${path} is refused`, async ({ page }) => {
          const { status } = await apiGet(page.context(), path);
          expect(status).toBe(403);
        });
      }
    });
  }

  test.describe('as a student', () => {
    test.use({ storageState: storageState('student') });

    for (const path of studentSurface) {
      test(`GET ${path} answers`, async ({ page }) => {
        const { status } = await apiGet(page.context(), path);
        expect(status).toBe(200);
      });
    }
  });
});

test.describe('a TA is confined to the sections he teaches', () => {
  test.use({ storageState: storageState('ta3') });

  test('his own section answers and a colleague\'s is refused', async ({ page }) => {
    // The TA's own list is already scoped to what he teaches; the administrator's list is the
    // whole faculty. The difference is the set he must be refused on.
    const own = await apiGet(page.context(), '/api/sections/?pageSize=200');
    expect(own.status).toBe(200);
    const mine = (own.body.data.items as any[]).map((s) => s.id);

    const admin = await page.context().browser()!.newContext({ storageState: storageState('admin') });
    const all = await listSections(admin);
    const foreign = all.filter((s) => !mine.includes(s.id) && s.staff.length > 0);

    expect(mine.length, 'the seeded TA must teach at least one section').toBeGreaterThan(0);
    expect(foreign.length, 'the seed must leave a section this TA does not teach').toBeGreaterThan(0);

    expect((await apiGet(page.context(), `/api/sections/${mine[0]}`)).status).toBe(200);

    for (const path of [
      `/api/sections/${foreign[0].id}`,
      `/api/sections/${foreign[0].id}/enrollments/`,
      `/api/attendance/sections/${foreign[0].id}/sheet.pdf`,
    ]) {
      const { status } = await apiGet(page.context(), path);
      expect(status, path).toBe(403);
    }

    await admin.close();
  });

  /**
   * BUG-01 (found 2027-01-01, fixed and re-tested the same day). The guard only fired when the
   * student had enrollments in scope, so a profile with none in scope was readable by anyone —
   * including a TA reading a doctor's record. These four cases are the regression guard.
   */
  test('a student in his own section is readable', async ({ page }) => {
    const own = await apiGet(page.context(), '/api/sections/?pageSize=200');
    const mine = (own.body.data.items as any[]).map((s) => s.id);
    expect(mine.length).toBeGreaterThan(0);

    const roster = await apiGet(page.context(), `/api/sections/${mine[0]}/enrollments/?pageSize=50`);
    const studentId = (roster.body.data.items ?? roster.body.data)[0].studentId;

    const { status } = await apiGet(page.context(), `/api/student-profiles/${studentId}/summary`);
    expect(status).toBe(200);
  });

  test('a staff account is not a student profile', async ({ page }) => {
    const admin = await page.context().browser()!.newContext({ storageState: storageState('admin') });
    const users = await apiGet(admin, '/api/users/?pageSize=300');
    const doctor = (users.body.data.items as any[]).find((u) => u.email === ACCOUNTS.doctor.email);
    expect(doctor, 'the seeded doctor must exist').toBeTruthy();

    const { status } = await apiGet(page.context(), `/api/student-profiles/${doctor.id}/summary`);
    expect(status).toBe(403);

    await admin.close();
  });

  test('a term that narrows the student out of scope is refused', async ({ page }) => {
    const own = await apiGet(page.context(), '/api/sections/?pageSize=200');
    const mine = (own.body.data.items as any[]).map((s) => s.id);
    const roster = await apiGet(page.context(), `/api/sections/${mine[0]}/enrollments/?pageSize=50`);
    const studentId = (roster.body.data.items ?? roster.body.data)[0].studentId;

    const { status } = await apiGet(
      page.context(),
      `/api/student-profiles/${studentId}/summary?termId=11111111-1111-1111-1111-111111111111`,
    );
    expect(status).toBe(403);
  });
});

test.describe('the administrator still reads every profile', () => {
  test.use({ storageState: storageState('admin') });

  test('any student and an unknown id', async ({ page }) => {
    const sections = await listSections(page.context());
    const roster = await apiGet(page.context(), `/api/sections/${sections[0].id}/enrollments/?pageSize=50`);
    const studentId = (roster.body.data.items ?? roster.body.data)[0].studentId;

    expect((await apiGet(page.context(), `/api/student-profiles/${studentId}/summary`)).status).toBe(200);
    expect(
      (await apiGet(page.context(), '/api/student-profiles/99999999-9999-9999-9999-999999999999/summary'))
        .status,
    ).toBe(404);
  });
});

test.describe('a doctor is confined to the offering he leads', () => {
  test.use({ storageState: storageState('doctor2') });

  test('another doctor\'s gradebook is refused', async ({ page }) => {
    const own = await apiGet(page.context(), '/api/offerings/?pageSize=200');
    expect(own.status).toBe(200);
    const mine = (own.body.data as any[]).map((o) => o.id);

    const admin = await page.context().browser()!.newContext({ storageState: storageState('admin') });
    const all = await apiGet(admin, '/api/offerings/?pageSize=200');
    const foreign = (all.body.data as any[]).filter((o) => !mine.includes(o.id));

    expect(mine.length, 'the seeded doctor must lead at least one offering').toBeGreaterThan(0);
    expect(foreign.length, 'the seed must leave an offering this doctor does not lead').toBeGreaterThan(0);

    expect((await apiGet(page.context(), `/api/gradebook/offerings/${mine[0]}`)).status).toBe(200);
    expect((await apiGet(page.context(), `/api/gradebook/offerings/${foreign[0].id}`)).status).toBe(403);

    await admin.close();
  });
});

test.describe('a student is confined to his own sections', () => {
  test.use({ storageState: storageState('student') });

  test('a section he is not enrolled in answers like a missing one', async ({ page }) => {
    const admin = await page.context().browser()!.newContext({ storageState: storageState('admin') });
    const sections = await listSections(admin);
    const mine = await apiGet(page.context(), '/api/me/sections');
    const myIds = new Set<string>((mine.body.data as { sectionId: string }[]).map((s) => s.sectionId));
    const foreign = sections.find((s) => !myIds.has(s.id));
    expect(foreign).toBeTruthy();

    const own = await apiGet(page.context(), `/api/my-sections/${[...myIds][0]}`);
    expect(own.status).toBe(200);

    const { status } = await apiGet(page.context(), `/api/my-sections/${foreign!.id}`);
    expect(status).toBe(404);

    await admin.close();
  });

  test('his own section page carries no classmate names', async ({ page }) => {
    const mine = await apiGet(page.context(), '/api/me/sections');
    const first = (mine.body.data as { sectionId: string }[])[0];
    const own = await apiGet(page.context(), `/api/my-sections/${first.sectionId}`);
    expect(own.status).toBe(200);
    const text = JSON.stringify(own.body);
    expect(text).not.toContain('universityCode');
    expect(text).not.toContain('studentId');
  });
});
