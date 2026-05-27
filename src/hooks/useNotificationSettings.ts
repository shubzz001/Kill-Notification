import { useEffect, useCallback, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../redux/store';
import {
  fetchNotificationSettings,
  updateNotificationSettings,
  toggleGlobalNotifications,
} from '../redux/notificationSlice';
import { NotificationSettings } from '../storage/notificationStorage';
import { NotificationService } from '../services/notificationService';

export const useNotificationSettings = () => {
  const dispatch = useAppDispatch();
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const { settings, isLoading, error } = useAppSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotificationSettings());
    const loadToken = async () => {
      try {
        const service = NotificationService.getInstance();
        const token = await service.getFcmToken();
        setFcmToken(token);
      } catch (err) {
        console.warn('Failed to load FCM token in hook:', err);
      }
    };
    loadToken();
  }, [dispatch]);

  const handleToggleGlobal = useCallback(
    async (isEnabled: boolean) => {
      try {
        if (isEnabled) {
          const service = NotificationService.getInstance();
          await service.requestSystemPermissions();
        }
        await dispatch(toggleGlobalNotifications(isEnabled)).unwrap();
      } catch (err) {
        console.error('Failed to toggle global notifications:', err);
      }
    },
    [dispatch]
  );

  const handleUpdateSubSetting = useCallback(
    async (key: keyof Omit<NotificationSettings, 'lastUpdated'>, value: boolean) => {
      try {
        const updatedSettings: NotificationSettings = {
          ...settings,
          [key]: value,
        };
        await dispatch(updateNotificationSettings(updatedSettings)).unwrap();
      } catch (err) {
        console.error(`Failed to update setting ${key}:`, err);
      }
    },
    [dispatch, settings]
  );

  const triggerSimulation = useCallback(
    async (title: string, body: string, type: 'marketing' | 'transactional' | 'system') => {
      const service = NotificationService.getInstance();
      return await service.simulateMockPush(title, body, type);
    },
    []
  );

  const triggerRealPush = useCallback(
    async (title: string, body: string, type: 'marketing' | 'transactional' | 'system') => {
      const service = NotificationService.getInstance();
      if (!fcmToken) {
        return { success: false, message: 'FCM Token is missing or not registered.' };
      }
      return await service.sendRealPushNotification(fcmToken, title, body, type);
    },
    [fcmToken]
  );

  return {
    settings,
    isLoading,
    error,
    toggleGlobal: handleToggleGlobal,
    updateSubSetting: handleUpdateSubSetting,
    triggerSimulation,
    triggerRealPush,
    fcmToken,
  };
};
