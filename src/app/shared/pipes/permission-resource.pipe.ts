import { Pipe } from '@angular/core';

/** Translation keys for the seeded permission resources. */
export const PERMISSION_RESOURCE_KEYS: Record<string, string> = {
  users: 'roles.resources.users',
  roles: 'roles.resources.roles',
  permissions: 'roles.resources.permissions',
  notifications: 'roles.resources.notifications',
  'academic-years': 'roles.resources.academic-years',
  terms: 'roles.resources.terms',
  courses: 'roles.resources.courses',
  offerings: 'roles.resources.offerings',
  venues: 'roles.resources.venues',
  sections: 'roles.resources.sections',
  timetable: 'roles.resources.timetable',
  'schedule-slots': 'roles.resources.schedule-slots',
  sessions: 'roles.resources.sessions',
  'curriculum-weeks': 'roles.resources.curriculum-weeks',
  'curriculum-resources': 'roles.resources.curriculum-resources',
  'section-notices': 'roles.resources.section-notices',
  enrollments: 'roles.resources.enrollments',
  attendance: 'roles.resources.attendance',
  'assessment-items': 'roles.resources.assessment-items',
  'grade-records': 'roles.resources.grade-records',
  bonus: 'roles.resources.bonus',
  'student-profiles': 'roles.resources.student-profiles',
};

/**
 * Maps a permission resource slug to its translation key.
 * Unknown (custom) slugs fall back to the raw slug.
 * Usage: {{ row.resource | permissionResource | translate }}
 */
@Pipe({ name: 'permissionResource' })
export class PermissionResourcePipe {
  transform(value: string | null | undefined) {
    if (!value) return value;
    return PERMISSION_RESOURCE_KEYS[value] ?? value;
  }
}
