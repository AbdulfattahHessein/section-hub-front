import { expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';

export type Role = 'admin' | 'doctor' | 'doctor2' | 'ta' | 'ta3' | 'student' | 'student2';

export interface Account {
  role: Role;
  email: string;
  password: string;
  /** Where this account belongs once signed in. */
  home: string;
}

/**
 * Demo accounts seeded by the API (Database/Seeders/DemoUsersSeedData.cs and AdminSeedData).
 * Override any of them from the environment when running against another environment.
 */
export const ACCOUNTS: Record<Role, Account> = {
  admin: {
    role: 'admin',
    email: process.env.E2E_ADMIN_EMAIL ?? 'admin@sectionhub.local',
    password: process.env.E2E_ADMIN_PASSWORD ?? 'Admin@123456',
    home: '/',
  },
  doctor: {
    role: 'doctor',
    email: process.env.E2E_DOCTOR_EMAIL ?? 'lead@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/staff',
  },
  doctor2: {
    role: 'doctor2',
    email: process.env.E2E_DOCTOR2_EMAIL ?? 'lead2@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/staff',
  },
  ta: {
    role: 'ta',
    email: process.env.E2E_TA_EMAIL ?? 'ta@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/staff',
  },
  ta3: {
    role: 'ta3',
    email: process.env.E2E_TA3_EMAIL ?? 'ta3@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/staff',
  },
  student: {
    role: 'student',
    email: process.env.E2E_STUDENT_EMAIL ?? 'student@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/student',
  },
  student2: {
    role: 'student2',
    email: process.env.E2E_STUDENT2_EMAIL ?? 'student2@sectionhub.local',
    password: process.env.E2E_PASSWORD ?? 'Test@123456',
    home: '/student',
  },
};

export function storageState(role: Role): string {
  return `./.auth/${role}.json`;
}

/** Reads the double-submit CSRF cookie the API sets on any response. */
export async function xsrf(context: BrowserContext | APIRequestContext): Promise<string> {
  const cookies =
    'cookies' in context ? await context.cookies() : await (context as APIRequestContext).storageState();
  const list = Array.isArray(cookies) ? cookies : cookies.cookies;
  return list.find((c) => c.name === 'XSRF-TOKEN')?.value ?? '';
}

/** Signs in through the API on the given context, which keeps the auth cookie for later pages. */
export async function loginWithApi(context: BrowserContext, account: Account): Promise<void> {
  const request = context.request;
  await request.get('/api/auth/me');
  const token = await xsrf(context);
  const response = await request.post('/api/auth/login', {
    headers: { 'X-XSRF-TOKEN': token },
    data: { email: account.email, password: account.password },
  });
  expect(response.ok(), `login failed for ${account.email}: ${response.status()}`).toBeTruthy();
}

/** Signs in the way a person does: the real form on the login page. */
export async function loginWithUi(page: Page, account: Account): Promise<void> {
  await page.goto('/login');
  await page.locator('#login-email').fill(account.email);
  await page.locator('#login-password').fill(account.password);
  await page.getByRole('button', { name: /دخول|Sign in|Login/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
}

/**
 * GET as the current session, returning status and parsed body.
 *
 * The API allows 100 requests a minute per account; a run that trips it would look like a broken
 * page. A 429 is waited out (up to twice) rather than reported as a failure.
 */
export async function apiGet(
  context: BrowserContext,
  path: string,
): Promise<{ status: number; body: any }> {
  let response = await context.request.get(path);
  for (let attempt = 0; attempt < 2 && response.status() === 429; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 20_000));
    response = await context.request.get(path);
  }
  const text = await response.text();
  let body: any = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* non-JSON (PDF, HTML) — keep the raw text length as the body */
    body = { rawLength: text.length };
  }
  return { status: response.status(), body };
}

/**
 * Navigates, and waits out the API's per-account rate limit instead of recording it as a broken
 * page. The limit is 100 requests a minute per account; a page that renders the raw 429 body is
 * the limiter answering, not the app failing.
 */
export async function gotoApp(page: Page, path: string): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(path);
    const body = await page.locator('body').innerText().catch(() => '');
    if (!body.includes('too many requests')) return;
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
}

/** Waits for the app shell to finish its first render (it shows a loading status until then). */
export async function waitForApp(page: Page): Promise<void> {
  await expect(page.locator('body')).not.toContainText('بنجهّز الصفحة', { timeout: 25_000 });
}

export interface SectionRow {
  id: string;
  courseCode: string;
  sectionNumber: string;
  courseOfferingId: string;
  staff: { tA_UserId: string; tA_Name: string; isPrimary: boolean }[];
}

/** Reads the section list as the given (administrator) session. */
export async function listSections(context: BrowserContext): Promise<SectionRow[]> {
  const { status, body } = await apiGet(context, '/api/sections/?pageSize=200');
  expect(status, 'admin must be able to list sections').toBe(200);
  return body.data.items as SectionRow[];
}
