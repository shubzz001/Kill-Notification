import firebase from '@react-native-firebase/app';
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { notificationHandler, FCMNotificationPayload } from '../utils/notificationHandler';
import { Platform, PermissionsAndroid } from 'react-native';

export class NotificationService {
  private static instance: NotificationService;
  private unsubscribeForegroundListener?: () => void;
  private isNativeFirebaseAvailable = false;
  private fcmToken: string | null = null;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public async getFcmToken(): Promise<string | null> {
    if (this.fcmToken) return this.fcmToken;
    try {
      if (this.isNativeFirebaseAvailable || firebase.apps.length > 0) {
        const token = await messaging().getToken();
        this.fcmToken = token;
        return token;
      }
    } catch (error) {
      console.warn('[NotificationService] Failed to retrieve FCM token:', error);
    }
    return null;
  }

  public async requestSystemPermissions(): Promise<boolean> {
    try {
      if (Platform.OS === 'ios') {
        if (!this.isNativeFirebaseAvailable) return true;
        const authStatus = await messaging().requestPermission();
        return (
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL
        );
      }

      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          const hasPermission = await PermissionsAndroid.check('android.permission.POST_NOTIFICATIONS');
          if (hasPermission) return true;

          const granted = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS', {
            title: 'Notification Permission',
            message: 'Allow this app to send you marketing deals, focus alerts, and transaction receipts.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'Allow',
          });
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('[NotificationService] Failed requesting permissions:', error);
      return false;
    }
  }

  public async initialize(): Promise<void> {
    try {
      console.log('[NotificationService] Initializing FCM Services...');
      if (Platform.OS === 'android') {
        await notifee.createChannel({
          id: 'default',
          name: 'Default System Notifications',
          importance: AndroidImportance.HIGH,
        });
      }

      const token = await messaging().getToken();
      this.fcmToken = token;

      console.log('================================================================');
      console.log('[FCM] ACTIVE DEVICE REGISTRATION TOKEN:', token);
      console.log('================================================================');

      this.isNativeFirebaseAvailable = true;
      const isGranted = await this.requestSystemPermissions();

      if (isGranted) {
        this.setupForegroundListener();
        this.setupBackgroundListener();
      } else {
        console.warn('[NotificationService] Push notification permissions denied by system.');
      }
    } catch (error: any) {
      this.isNativeFirebaseAvailable = false;
      console.warn('[NotificationService] Running in developer sandbox mode:', error.message);
    }
  }

  private setupForegroundListener(): void {
    if (!this.isNativeFirebaseAvailable) return;

    if (this.unsubscribeForegroundListener) {
      this.unsubscribeForegroundListener();
    }

    this.unsubscribeForegroundListener = messaging().onMessage(
      async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
        console.log('[NotificationService] Foreground Push Received:', remoteMessage);

        const payload: FCMNotificationPayload = {
          data: remoteMessage.data,
          notification: remoteMessage.notification,
        };

        const evaluation = await notificationHandler.evaluateIncomingNotification(payload);
        if (!evaluation.shouldProcess) {
          console.log(`[NotificationService] Suppressed: ${evaluation.reason}`);
          return;
        }

        this.displayLocalAlert(
          payload.notification?.title || payload.data?.title || 'New Update',
          payload.notification?.body || payload.data?.body || '',
          payload.data?.type
        );
      }
    );
  }

  private setupBackgroundListener(): void {
    if (!this.isNativeFirebaseAvailable) return;

    messaging().setBackgroundMessageHandler(
      async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
        console.log('[NotificationService] Background Push Received:', remoteMessage);

        const payload: FCMNotificationPayload = {
          data: remoteMessage.data,
          notification: remoteMessage.notification,
        };

        const evaluation = await notificationHandler.evaluateIncomingNotification(payload);
        if (!evaluation.shouldProcess) {
          console.log(`[NotificationService] Suppressed: ${evaluation.reason}`);
          return Promise.resolve();
        }

        return Promise.resolve();
      }
    );
  }

  private async displayLocalAlert(title: string, body: string, type?: string): Promise<void> {
    try {
      await notifee.displayNotification({
        title: `${type ? `[${type.toUpperCase()}] ` : ''}${title}`,
        body: body,
        android: {
          channelId: 'default',
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
        },
      });
    } catch (error) {
      console.error('[NotificationService] Error displaying notification:', error);
    }
  }

  public async sendRealPushNotification(
    targetToken: string,
    title: string,
    body: string,
    type: 'marketing' | 'transactional' | 'system'
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('http://localhost:3000/api/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targetToken, type, title, body }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        return { success: false, message: 'Invalid response from local server.' };
      }

      if (response.ok && data.success) {
        return { success: true, message: 'Notification dispatched via real FCM network.' };
      }
      return { success: false, message: data.error || 'Server error occurred' };
    } catch (error: any) {
      console.error('[NotificationService] Connection failed:', error);
      return { success: false, message: 'Could not connect to local server. Make sure "node server.js" is running.' };
    }
  }

  public async simulateMockPush(
    title: string,
    body: string,
    type: 'marketing' | 'transactional' | 'system'
  ): Promise<{ success: boolean; evaluationReason: string }> {
    const payload: FCMNotificationPayload = {
      data: { type, title, body },
    };

    const evaluation = await notificationHandler.evaluateIncomingNotification(payload);

    if (evaluation.shouldProcess) {
      await this.displayLocalAlert(title, body, type);
      return { success: true, evaluationReason: evaluation.reason || 'ALLOWED' };
    }
    console.log(`[NotificationService] Simulated push suppressed: ${evaluation.reason}`);
    return { success: false, evaluationReason: evaluation.reason || 'KILLED' };
  }

  public destroy(): void {
    if (this.unsubscribeForegroundListener) {
      this.unsubscribeForegroundListener();
    }
  }
}
