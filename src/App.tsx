import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import notifee from '@notifee/react-native';
import { store } from './redux/store';
import { NotificationService } from './services/notificationService';
import { NotificationSettingsScreen } from './screens/NotificationSettingsScreen';

notifee.onBackgroundEvent(async ({ type, detail }) => {
  console.log('[Notifee] Background Event Intercepted:', type, detail);
});

export default function App() {
  useEffect(() => {

    const notificationService = NotificationService.getInstance();
    notificationService.initialize();

    return () => {

      notificationService.destroy();
    };
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <NotificationSettingsScreen />
      </SafeAreaProvider>
    </Provider>
  );
}
