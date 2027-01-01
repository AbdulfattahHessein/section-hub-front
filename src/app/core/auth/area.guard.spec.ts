import { describe, expect, it } from 'vitest';
import { routes } from '../../app.routes';
import { areaHasPage, firstSegment } from './area.guard';

/**
 * An administrator's address opened by a staff account is answered with "no access" when the
 * staff area has no such page — the guard decides that from the real route table, so this reads
 * the real one rather than a copy of it that could drift.
 */
describe('areaHasPage', () => {
  it('reads the first segment of an address', () => {
    expect(firstSegment('/roles')).toBe('roles');
    expect(firstSegment('/roles?x=1')).toBe('roles');
    expect(firstSegment('/')).toBe('');
    expect(firstSegment('')).toBe('');
  });

  it('finds an administrator-only page missing from the staff area', () => {
    // BUG-02: a TA opening /roles used to land on /staff/roles and a 404 page.
    expect(areaHasPage(routes, 'admin', 'roles')).toBe(true);
    expect(areaHasPage(routes, 'staff', 'roles')).toBe(false);
    expect(areaHasPage(routes, 'staff', 'users')).toBe(false);
    expect(areaHasPage(routes, 'staff', 'settings')).toBe(false);
  });

  it('finds the pages the staff area really has', () => {
    for (const page of ['sections', 'grading', 'attendance', 'curriculum', 'notifications', 'no-access'])
      expect(areaHasPage(routes, 'staff', page)).toBe(true);
  });

  it('treats the area root as a page', () => {
    expect(areaHasPage(routes, 'staff', '')).toBe(true);
  });
});
