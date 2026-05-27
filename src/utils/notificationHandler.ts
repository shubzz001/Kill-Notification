import { notificationStorage, NotificationSettings } from '../storage/notificationStorage';

export interface FCMNotificationPayload {
  data?: {
    type?: 'marketing' | 'transactional' | 'system' | string;
    title?: string;
    body?: string;
    [key: string]: any;
  };
  notification?: {
    title?: string;
    body?: string;
  };
}

export const notificationHandler = {

  async evaluateIncomingNotification(payload: FCMNotificationPayload): Promise<{
    shouldProcess: boolean;
    reason?: 'KILLED_GLOBAL' | 'MARKETING_DISABLED' | 'TRANSACTIONAL_DISABLED' | 'ALLOWED';
  }> {
    try {

      const settings: NotificationSettings = await notificationStorage.getSettings();

      if (!settings.isEnabled) {
        console.warn('[NotificationHandler] Notification BLOCKED: Global Kill Notifications is ACTIVE.');
        return { shouldProcess: false, reason: 'KILLED_GLOBAL' };
      }

      const notificationType = payload.data?.type;

      if (notificationType === 'marketing' && !settings.allowMarketing) {
        console.warn('[NotificationHandler] Notification BLOCKED: Marketing notifications are disabled.');
        return { shouldProcess: false, reason: 'MARKETING_DISABLED' };
      }

      if (notificationType === 'transactional' && !settings.allowTransactional) {
        console.warn('[NotificationHandler] Notification BLOCKED: Transactional notifications are disabled.');
        return { shouldProcess: false, reason: 'TRANSACTIONAL_DISABLED' };
      }

      return { shouldProcess: true, reason: 'ALLOWED' };
    } catch (error) {
      console.error('[NotificationHandler] Error evaluating incoming notification:', error);

      return { shouldProcess: false, reason: 'KILLED_GLOBAL' };
    }
  },

  formatMockNotification(payload: FCMNotificationPayload) {
    return {
      title: payload.notification?.title || payload.data?.title || 'Notification',
      body: payload.notification?.body || payload.data?.body || '',
      type: payload.data?.type || 'system',
      timestamp: new Date().toISOString(),
    };
  },
};
