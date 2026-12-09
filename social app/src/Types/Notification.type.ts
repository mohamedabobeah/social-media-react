
export interface NotificationUserType {
  _id: string;
  name: string;
  photo: string;
}

export interface NotificationEntityType {
  _id: string;
  body?: string;
  image?: string;
  user?: string;
  commentsCount?: number;
  likesCount?: number;
  sharesCount?: number;
}

export interface NotificationType {
  _id: string;
  recipient: NotificationUserType;
  actor: NotificationUserType;
  type: string;
  entityType: string;
  entityId: string;
  isRead: boolean;
  createdAt: string;
  entity?: NotificationEntityType | null;
}
