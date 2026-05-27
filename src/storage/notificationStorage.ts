import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationSettings {
  isEnabled: boolean;
  allowMarketing: boolean;
  allowTransactional: boolean;
  lastUpdated: string;
}

const STORAGE_KEYS = {
  NOTIFICATION_SETTINGS: '@app:notification_settings',
};

const DEFAULT_SETTINGS: NotificationSettings = {
  isEnabled: true,
  allowMarketing: true,
  allowTransactional: true,
  lastUpdated: new Date().toISOString(),
};

export const notificationStorage = {

  async getSettings(): Promise<NotificationSettings> {
    try {

      const jsonValue = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_SETTINGS);
      if (jsonValue !== null) {
        const parsed = JSON.parse(jsonValue) as NotificationSettings;
        return parsed;
      }

      await this.saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('[NotificationStorage] Error reading settings from AsyncStorage:', error);

      return DEFAULT_SETTINGS;
    }
  },

  async saveSettings(settings: NotificationSettings): Promise<boolean> {
    try {

      const updatedSettings = {
        ...settings,
        lastUpdated: new Date().toISOString(),
      };
      const jsonValue = JSON.stringify(updatedSettings);
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATION_SETTINGS, jsonValue);
      return true;
    } catch (error) {
      console.error('[NotificationStorage] Error writing settings to AsyncStorage:', error);
      return false;
    }
  },

  async setGlobalEnabled(isEnabled: boolean): Promise<NotificationSettings> {
    try {

      const current = await this.getSettings();
      const updated: NotificationSettings = {
        ...current,
        isEnabled,
      };
      await this.saveSettings(updated);
      return updated;
    } catch (error) {
      console.error('[NotificationStorage] Error toggling global notification settings:', error);
      throw error;
    }
  },

  async clearSettings(): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.NOTIFICATION_SETTINGS);
      return true;
    } catch (error) {
      console.error('[NotificationStorage] Error clearing settings:', error);
      return false;
    }
  },
};
