import { test as setup } from '@playwright/test';
import { mkdir, stat } from 'node:fs/promises';
import { ACCOUNTS, loginWithApi, storageState, type Role } from './support';

/**
 * One sign-in per role, reused by every spec. The API allows five logins per minute per IP, so
 * signing in per test would throttle the suite.
 */
const ROLES: Role[] = ['admin', 'doctor', 'doctor2', 'ta', 'ta3', 'student', 'student2'];

setup('sign in every demo role', async ({ browser }) => {
  setup.setTimeout(180_000);
  await mkdir('./.auth', { recursive: true });

  const fresh = async (path: string): Promise<boolean> => {
    try {
      const info = await stat(path);
      return Date.now() - info.mtimeMs < 20 * 60 * 1000;
    } catch {
      return false;
    }
  };

  for (const [index, role] of ROLES.entries()) {
    // A session saved in the last twenty minutes is reused: re-signing in on every run would
    // trip the five-logins-per-minute limiter and read as a login failure.
    if (await fresh(storageState(role))) continue;
    // The API throttles logins to five per minute per IP: pace the sign-ins instead of tripping
    // the limiter, which would look like a login bug in the report.
    if (index > 0 && index % 4 === 0) await new Promise((r) => setTimeout(r, 61_000));

    const context = await browser.newContext();
    await loginWithApi(context, ACCOUNTS[role]);
    await context.storageState({ path: storageState(role) });
    await context.close();
  }
});
