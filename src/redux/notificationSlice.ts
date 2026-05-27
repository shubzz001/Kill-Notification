import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { notificationStorage, NotificationSettings } from '../storage/notificationStorage';

export interface NotificationState {
  settings: NotificationSettings;
  isLoading: boolean;
  error: string | null;
}

const initialSettingsState: NotificationSettings = {
  isEnabled: true,
  allowMarketing: true,
  allowTransactional: true,
  lastUpdated: new Date().toISOString(),
};

const initialState: NotificationState = {
  settings: initialSettingsState,
  isLoading: false,
  error: null,
};

export const fetchNotificationSettings = createAsyncThunk(
  'notifications/fetchSettings',
  async (_, { rejectWithValue }) => {
    try {

      const settings = await notificationStorage.getSettings();
      return settings;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch notification settings');
    }
  }
);

export const updateNotificationSettings = createAsyncThunk(
  'notifications/updateSettings',
  async (newSettings: NotificationSettings, { rejectWithValue }) => {
    try {

      const success = await notificationStorage.saveSettings(newSettings);
      if (!success) {
        throw new Error('AsyncStorage save operation failed');
      }
      return newSettings;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update notification settings');
    }
  }
);

export const toggleGlobalNotifications = createAsyncThunk(
  'notifications/toggleGlobal',
  async (isEnabled: boolean, { rejectWithValue }) => {
    try {

      const updatedSettings = await notificationStorage.setGlobalEnabled(isEnabled);
      return updatedSettings;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to toggle global notification status');
    }
  }
);

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {

    setSettingsLocally: (state, action: PayloadAction<NotificationSettings>) => {
      state.settings = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(fetchNotificationSettings.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNotificationSettings.fulfilled, (state, action: PayloadAction<NotificationSettings>) => {
        state.isLoading = false;
        state.settings = action.payload;
      })
      .addCase(fetchNotificationSettings.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(updateNotificationSettings.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateNotificationSettings.fulfilled, (state, action: PayloadAction<NotificationSettings>) => {
        state.isLoading = false;
        state.settings = action.payload;
      })
      .addCase(updateNotificationSettings.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(toggleGlobalNotifications.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(toggleGlobalNotifications.fulfilled, (state, action: PayloadAction<NotificationSettings>) => {
        state.isLoading = false;
        state.settings = action.payload;
      })
      .addCase(toggleGlobalNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSettingsLocally, clearError } = notificationSlice.actions;
export default notificationSlice.reducer;
