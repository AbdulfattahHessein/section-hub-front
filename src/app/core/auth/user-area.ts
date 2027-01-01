import { MeUser } from './auth.service';
import { UserType } from './user-type';

/**
 * The three areas the application is split into. Each area has its own routes, its own
 * navigation and its own pages; nothing inside a page decides which role is looking at it.
 */
export type Area = 'admin' | 'staff' | 'student';

/**
 * Which area an account belongs to. The Admin role decides first: a system administrator is
 * often also a professor, and the administrator's home is the one that answers his questions.
 * Everyone who is not an administrator or a student is staff (a TA or a doctor).
 */
export function areaOf(user: MeUser | null): Area {
  if (!user) return 'student';
  if (user.roles?.includes('Admin')) return 'admin';
  return user.userType === UserType.Student ? 'student' : 'staff';
}
