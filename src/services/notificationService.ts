import firebase from '@react-native-firebase/app';
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { notificationHandler, FCMNotificationPayload } from '../utils/notificationHandler';
import { Alert, Platform, PermissionsAndroid } from 'react-native';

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
        if (!this.isNativeFirebaseAvailable) {
          console.log('[NotificationService] Bypassing iOS native prompt in Sandbox mode.');
          return true;
        }
        const authStatus = await messaging().requestPermission();
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;
        return enabled;
      }

      if (Platform.OS === 'android') {

        if (Platform.Version >= 33) {
          const hasPermission = await PermissionsAndroid.check(
            'android.permission.POST_NOTIFICATIONS'
          );
          if (hasPermission) return true;

          const granted = await PermissionsAndroid.request(
            'android.permission.POST_NOTIFICATIONS',
            {
              title: '🔔 Notification Center Permission',
              message: 'Allow this app to send you marketing deals, focus alerts, and transaction receipts.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'Allow',
            }
          );
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('[NotificationService] Failed requesting system permissions:', error);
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

      console.log('[NotificationService] Accessing native FCM instance...');
      const token = await messaging().getToken();
      this.fcmToken = token;
      
      console.log('================================================================');
      console.log('🔥 [FCM] ACTIVE DEVICE REGISTRATION TOKEN:');
      console.log(token);
      console.log('================================================================');

      this.isNativeFirebaseAvailable = true;
      console.log('[NotificationService] Native FCM initialized successfully.');

      const isGranted = await this.requestSystemPermissions();

      if (isGranted) {
        console.log('[NotificationService] System permission granted. Initializing active listeners...');

        this.setupForegroundListener();

        this.setupBackgroundListener();
      } else {
        console.warn('[NotificationService] Push notification permissions denied by system.');
      }
    } catch (error: any) {
      this.isNativeFirebaseAvailable = false;
      console.warn(
        '⚠️ [NotificationService] Bypassing native FCM listeners. Running in developer sandbox mode.\n' +
        'Reason: google-services.json / GoogleService-Info.plist are missing or mock. The application will run smoothly using the integrated settings & simulation panel.\n' +
        'Error info:', error.message
      );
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
          console.log(`[NotificationService] Foreground notification suppressed. Reason: ${evaluation.reason}`);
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
        console.log('[NotificationService] Background/Headless Push Received:', remoteMessage);

        const payload: FCMNotificationPayload = {
          data: remoteMessage.data,
          notification: remoteMessage.notification,
        };

        const evaluation = await notificationHandler.evaluateIncomingNotification(payload);

        if (!evaluation.shouldProcess) {
          console.log(
            `[NotificationService] Background headless task suppressed. Reason: ${evaluation.reason}`
          );
          return Promise.resolve();
        }

        this.processBackgroundData(remoteMessage.data);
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
      console.error('[NotificationService] Error displaying native statusbar notification:', error);
    }
  }

  private processBackgroundData(data: any): void {
    console.log('[NotificationService] Processing allowed background data sync payload:', data);
  }

  public async simulateMockPush(
    title: string,
    body: string,
    type: 'marketing' | 'transactional' | 'system'
  ): Promise<{ success: boolean; evaluationReason: string }> {

    const payload: FCMNotificationPayload = {
      data: {
        type,
        title,
        body,
      },
    };

    const evaluation = await notificationHandler.evaluateIncomingNotification(payload);

    if (evaluation.shouldProcess) {
      await this.displayLocalAlert(title, body, type);
      return { success: true, evaluationReason: evaluation.reason || 'ALLOWED' };
    } else {
      console.log(`[NotificationService] Simulated push suppressed. Reason: ${evaluation.reason}`);
      return { success: false, evaluationReason: evaluation.reason || 'KILLED' };
    }
  }

  public destroy(): void {
    if (this.unsubscribeForegroundListener) {
      this.unsubscribeForegroundListener();
    }
  }
}
