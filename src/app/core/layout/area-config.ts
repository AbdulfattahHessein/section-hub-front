import { InjectionToken, Provider } from '@angular/core';
import { Area } from '../auth/user-area';
import { AppPermissions } from '../auth/permissions';

export interface NavLink {
  labelKey: string;
  route: string;
  /** Omit it for a link that every account in the area may open — the area itself is the guard. */
  perm?: string;
  exact?: boolean;
}

export interface NavGroup {
  titleKey: string;
  icon: string;
  items: NavLink[];
}

/**
 * What one area's shell shows: its own menu, its own home, its own notification inbox.
 * The shell component reads this instead of asking which role is signed in.
 */
export interface AreaConfig {
  area: Area;
  homeRoute: string;
  notificationsRoute: string;
  /** The year/term picker only means something where pages are not already scoped to one person. */
  showAcademicPicker: boolean;
  navGroups: NavGroup[];
  /** Single pages that sit beside the home link rather than inside a group. */
  topLinks?: NavLink[];
  /** Pages reached from a card rather than the menu, still worth naming in the header. */
  extraTitles: { labelKey: string; route: string }[];
}

export const AREA_CONFIG = new InjectionToken<AreaConfig>('AREA_CONFIG');

export function provideArea(config: AreaConfig): Provider {
  return { provide: AREA_CONFIG, useValue: config };
}

const academicGroup = (prefix: string): NavGroup => ({
  titleKey: 'nav.groups.academic',
  icon: 'pi pi-calendar',
  items: [
    { labelKey: 'academic.years', route: `${prefix}/academic/years`, perm: AppPermissions.yearsView },
    { labelKey: 'academic.terms', route: `${prefix}/academic/terms`, perm: AppPermissions.termsView },
    { labelKey: 'academic.courses', route: `${prefix}/academic/courses`, perm: AppPermissions.coursesView },
    {
      labelKey: 'academic.offerings',
      route: `${prefix}/academic/offerings`,
      perm: AppPermissions.offeringsView,
    },
  ],
});

const teachingGroup = (prefix: string): NavGroup => ({
  titleKey: 'nav.groups.teaching',
  icon: 'pi pi-book',
  items: [
    {
      labelKey: 'sections.title',
      route: `${prefix}/sections`,
      perm: AppPermissions.sectionsView,
      exact: true,
    },
    {
      labelKey: 'sections.schedule',
      route: `${prefix}/sections/schedule`,
      perm: AppPermissions.sessionsView,
    },
    {
      labelKey: 'timetable.title',
      route: `${prefix}/sections/timetable`,
      perm: AppPermissions.timetableView,
    },
    { labelKey: 'curriculum.title', route: `${prefix}/curriculum`, perm: AppPermissions.weeksView },
    {
      labelKey: 'grading.gradebook',
      route: `${prefix}/grading`,
      perm: AppPermissions.gradesView,
      exact: true,
    },
    { labelKey: 'grading.items', route: `${prefix}/grading/items`, perm: AppPermissions.itemsView },
    {
      labelKey: 'grading.audit.title',
      route: `${prefix}/grading/audit`,
      perm: AppPermissions.gradeAuditView,
    },
  ],
});

const swapsGroup = (prefix: string): NavGroup => ({
  titleKey: 'nav.groups.swaps',
  icon: 'pi pi-arrow-right-arrow-left',
  items: [
    {
      labelKey: 'swaps.myRequests',
      route: `${prefix}/swaps`,
      perm: AppPermissions.swapsView,
      exact: true,
    },
    {
      labelKey: 'swaps.proposals',
      route: `${prefix}/swaps/proposals`,
      perm: AppPermissions.swapsView,
    },
    {
      labelKey: 'swaps.review',
      route: `${prefix}/swaps/review`,
      perm: AppPermissions.swapsViewAll,
    },
  ],
});

/** The administrator's area: the same menu the application had before the split. */
export const adminArea: AreaConfig = {
  area: 'admin',
  homeRoute: '/',
  notificationsRoute: '/notifications',
  showAcademicPicker: true,
  navGroups: [
    academicGroup(''),
    teachingGroup(''),
    {
      titleKey: 'nav.groups.people',
      icon: 'pi pi-users',
      items: [
        { labelKey: 'users.title', route: '/users', perm: AppPermissions.usersView },
        { labelKey: 'roles.title', route: '/roles', perm: AppPermissions.rolesView, exact: true },
        {
          labelKey: 'roles.permissionsTitle',
          route: '/roles/permissions',
          perm: AppPermissions.permissionsView,
        },
      ],
    },
    {
      titleKey: 'nav.groups.settings',
      icon: 'pi pi-cog',
      items: [{ labelKey: 'nav.settings', route: '/settings', perm: AppPermissions.attendanceSettings }],
    },
    swapsGroup(''),
  ],
  extraTitles: [
    { labelKey: 'attendance.watch.title', route: '/attendance/watch' },
    { labelKey: 'attendance.title', route: '/attendance' },
    { labelKey: 'profile.title', route: '/students' },
    { labelKey: 'notifications.title', route: '/notifications' },
    { labelKey: 'venues.title', route: '/venues' },
    { labelKey: 'nav.dashboard', route: '/' },
  ],
};

/**
 * The staff area: one set of pages for the TA and the doctor, because they teach the same
 * sections and read the same screens. What each may change is the API's business, not a
 * different page's.
 */
export const staffArea: AreaConfig = {
  area: 'staff',
  homeRoute: '/staff',
  notificationsRoute: '/staff/notifications',
  showAcademicPicker: true,
  navGroups: [academicGroup('/staff'), teachingGroup('/staff'), swapsGroup('/staff')],
  extraTitles: [
    { labelKey: 'attendance.watch.title', route: '/staff/attendance/watch' },
    { labelKey: 'attendance.title', route: '/staff/attendance' },
    { labelKey: 'profile.title', route: '/staff/students' },
    { labelKey: 'notifications.title', route: '/staff/notifications' },
    { labelKey: 'venues.title', route: '/staff/venues' },
    { labelKey: 'nav.dashboard', route: '/staff' },
  ],
};

/**
 * The student area: only the student's own study. Nothing on these pages picks a course from
 * the faculty's catalogue, counts drafts or offers a teaching tool.
 */
export const studentArea: AreaConfig = {
  area: 'student',
  homeRoute: '/student',
  notificationsRoute: '/student/notifications',
  showAcademicPicker: false,
  topLinks: [
    {
      labelKey: 'notifications.title',
      route: '/student/notifications',
      perm: AppPermissions.notificationsView,
      exact: true,
    },
  ],
  navGroups: [
    {
      titleKey: 'nav.groups.study',
      icon: 'pi pi-book',
      items: [
        // The student area is guarded by account type, not by a permission: these three pages
        // read the student's own rows from /api/me/*, so nothing here waits on a permission
        // the student role does not carry.
        { labelKey: 'student.timetable', route: '/student/timetable' },
        { labelKey: 'curriculum.title', route: '/student/content' },
        { labelKey: 'student.grades', route: '/student/grades' },
      ],
    },
    swapsGroup('/student'),
  ],
  extraTitles: [
    { labelKey: 'student.sectionTitle', route: '/student/section' },
    { labelKey: 'notifications.title', route: '/student/notifications' },
    { labelKey: 'student.timetable', route: '/student/timetable' },
    { labelKey: 'curriculum.title', route: '/student/content' },
    { labelKey: 'student.grades', route: '/student/grades' },
    { labelKey: 'nav.dashboard', route: '/student' },
  ],
};
