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
}
