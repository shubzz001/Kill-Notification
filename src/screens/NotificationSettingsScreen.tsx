import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Clipboard,
} from 'react-native';
import { useNotificationSettings } from '../hooks/useNotificationSettings';
import { ToggleSwitch } from '../components/ToggleSwitch';

export const NotificationSettingsScreen: React.FC = () => {
  const {
    settings,
    isLoading,
    error,
    toggleGlobal,
    updateSubSetting,
    triggerSimulation,
    fcmToken,
  } = useNotificationSettings();

  const [simulationStatus, setSimulationStatus] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  const copyToClipboard = () => {
    if (fcmToken) {
      Clipboard.setString(fcmToken);
      setCopyStatus('✅ Token Copied!');
      setTimeout(() => setCopyStatus(null), 2500);
    }
  };

  const runMockNotification = async (type: 'marketing' | 'transactional' | 'system') => {

    let title = 'Test Alert';
    let body = 'This is a test notification payload.';

    if (type === 'marketing') {
      title = '🔥 Summer Sale Active!';
      body = 'Get 50% off all modern UI design courses now!';
    } else if (type === 'transactional') {
      title = '💳 Payment Successful';
      body = 'Your transaction for $24.99 has been processed.';
    } else {
      title = '⚙️ System Maintenence';
      body = 'App standard servers restart in 10 minutes.';
    }

    setSimulationStatus(`Simulating incoming ${type} push...`);
    const result = await triggerSimulation(title, body, type);

    if (result.success) {
      setSimulationStatus(`✅ Delivered successfully. Channel evaluation: ${result.evaluationReason}`);
    } else {
      setSimulationStatus(`🚫 Blocked/Suppressed! Reason: ${result.evaluationReason}`);
    }

    setTimeout(() => setSimulationStatus(null), 5000);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Notification Center</Text>
            <Text style={styles.headerSubtitle}>
              Manage how and when our servers send push alerts to your phone.
            </Text>
          </View>

          {/* Loader or Error */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#6366F1" />
              <Text style={styles.loadingText}>Syncing settings...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          )}

          {/* GLOBAL KILL SWITCH CARD */}
          <View style={styles.globalCard}>
            <ToggleSwitch
              label="Allow Push Notifications"
              subLabel="Toggling this off completely disables all types of incoming notification."
              value={settings.isEnabled}
              onValueChange={toggleGlobal}
              activeColor="#6366F1"
              inactiveColor="#334155"
            />
            {!settings.isEnabled && (
              <View style={styles.warningBadge}>
                <Text style={styles.warningBadgeText}>
                  🚫 ALL NOTIFICATIONS ARE CURRENTLY KILLED
                </Text>
              </View>
            )}
          </View>

          {/* GRANULAR CHANNELS SECTION */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Manage Alert Types</Text>

            <ToggleSwitch
              label="Marketing & Deals"
              value={settings.allowMarketing}
              onValueChange={(val) => updateSubSetting('allowMarketing', val)}
              disabled={!settings.isEnabled}
              activeColor="#4F46E5"
            />

            <ToggleSwitch
              label="Transactions & Billing"
              value={settings.allowTransactional}
              onValueChange={(val) => updateSubSetting('allowTransactional', val)}
              disabled={!settings.isEnabled}
              activeColor="#4F46E5"
            />
          </View>

          {/* FIREBASE FCM TOKEN REGISTRATION CARD */}
          <View style={styles.tokenCard}>
            <Text style={styles.tokenTitle}>🔑 Firebase FCM Target Token</Text>
            <Text style={styles.tokenSubtitle}>
              To send real push notifications from your Firebase console, copy this registration token for your device:
            </Text>

            <View style={styles.tokenInputContainer}>
              <TextInput
                style={styles.tokenText}
                value={fcmToken || 'Fetching FCM Token from Firebase...'}
                editable={true}
                selectTextOnFocus={true}
                showSoftInputOnFocus={false}
                multiline={true}
                scrollEnabled={false}
              />
            </View>

            <TouchableOpacity
              style={[
                styles.copyButton,
                copyStatus ? styles.copyButtonActive : null
              ]}
              onPress={copyToClipboard}
              disabled={!fcmToken}
            >
              <Text style={styles.copyButtonText}>
                {copyStatus || '⚡ Copy Token to Clipboard'}
              </Text>
            </TouchableOpacity>
          </View>



          {/* TESTING & QA PLAYGROUND */}
          <View style={styles.playgroundCard}>
            <View style={styles.playgroundHeaderRow}>
              <Text style={styles.playgroundTitle}>🔬 Notification Verification Playground</Text>
            </View>
            <Text style={styles.playgroundSubtitle}>
              Test how the notification suppression filter ("Kill Gate") acts in real-time. Trigger simulated mock push notifications below:
            </Text>

            <View style={styles.simulationButtonsRow}>
              <TouchableOpacity
                style={[styles.simButton, { backgroundColor: '#EC4899' }]}
                onPress={() => runMockNotification('marketing')}
              >
                <Text style={styles.simButtonText}>Simulate Marketing</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.simButton, { backgroundColor: '#10B981' }]}
                onPress={() => runMockNotification('transactional')}
              >
                <Text style={styles.simButtonText}>Simulate Transaction</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.simButton, { backgroundColor: '#3B82F6' }]}
                onPress={() => runMockNotification('system')}
              >
                <Text style={styles.simButtonText}>Simulate System</Text>
              </TouchableOpacity>
            </View>

            {simulationStatus && (
              <View style={styles.statusBox}>
                <Text style={styles.statusBoxText}>{simulationStatus}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 6,
    lineHeight: 20,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  loadingText: {
    marginLeft: 10,
    color: '#94A3B8',
    fontSize: 13,
  },
  errorContainer: {
    backgroundColor: '#7F1D1D',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#B91C1C',
  },
  errorText: {
    color: '#FEE2E2',
    fontSize: 14,
    fontWeight: '500',
  },
  globalCard: {
    marginBottom: 20,
  },
  warningBadge: {
    backgroundColor: '#7F1D1D',
    padding: 10,
    borderRadius: 10,
    marginTop: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#B91C1C',
  },
  warningBadgeText: {
    color: '#FCA5A5',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: 0.3,
  },

  playgroundCard: {
    backgroundColor: '#020617',
    borderColor: '#1E293B',
    borderWidth: 2,
    borderRadius: 16,
    padding: 18,
    marginTop: 10,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  playgroundHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  playgroundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6366F1',
  },
  playgroundSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
    marginBottom: 16,
  },
  simulationButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  simButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 10,
    textAlign: 'center',
  },
  statusBox: {
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  statusBoxText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  footerMetadata: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    marginTop: 20,
  },
  tokenCard: {
    backgroundColor: '#020617',
    borderColor: '#1E293B',
    borderWidth: 2,
    borderRadius: 16,
    padding: 18,
    marginTop: 10,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  tokenTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 8,
  },
  tokenSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
    marginBottom: 12,
  },
  tokenInputContainer: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 10,
    marginBottom: 8,
  },
  tokenText: {
    color: '#34D399',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'left',
    padding: 0,
  },
  copyButton: {
    backgroundColor: '#065F46',
    borderColor: '#059669',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  copyButtonActive: {
    backgroundColor: '#047857',
    borderColor: '#10B981',
  },
  copyButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
