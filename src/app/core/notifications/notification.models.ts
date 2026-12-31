/** Mirrors Domain/Modules/Notifications/NotificationType — persisted as integers. */
export const NotificationType = {
  login: 1,
  session: 2,
  attendance: 3,
  curriculum: 4,
  grades: 5,
  system: 6,
  swap: 7,
} as const;

export interface NotificationItem {
  id: string;
  type: number;
  title: string;
  message: string;
  relatedEntityId?: string | null;
  relatedEntityType?: string | null;
  route?: string | null;
  isRead: boolean;
  createdAtUtc: string;
}

export interface NotificationStats {
  total: number;
  unreadCount: number;
  readCount: number;
  /** One count per notification kind, so a chip can say how much is behind it. */
  byType?: Record<string, number> | null;
}

/**
 * The signed-in user's own preferences. Mirrors
 * Application/Modules/Notifications/GetMySettings.Response (camelCased).
 */
export interface NotificationSettings {
  notifySession: boolean;
  notifyAttendance: boolean;
  notifyCurriculum: boolean;
  notifyGrades: boolean;
  sendInSystem: boolean;
  sendViaEmail: boolean;
  sendViaSms: boolean;
  /** The mailbox notices are copied to; null keeps the login address in play. */
  notificationEmail?: string | null;
  /**
   * Whether this deployment can actually deliver mail. One server answer drives both the row's
   * enabled state and the note beside it, so the screen cannot promise a channel it cannot send.
   */
  emailAvailable: boolean;
}
