import React, { useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Copy, HardDrive, ShieldCheck, Trash2 } from 'lucide-react-native';

import {
  ConfirmationDialog,
  Divider,
  ScreenContainer,
  ScreenHeader,
  ScrollContainer,
  SectionContainer,
  SectionHeader,
  SettingsRow,
  ThemeSelector,
  ToastNotification,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { useHistoryStore } from '@/features/history/history.store';
import {
  calculateLocalCacheSummary,
  purgeLocalCache,
} from '@/features/settings/cache-manager';
import {
  copyOrShareDeviceId,
  formatDeviceIdShort,
} from '@/features/settings/device-copy';
import { useHaptics } from '@/hooks/use-haptics';
import { getDeviceIdPreview } from '@/services/storage/device-identity';

export default function SettingsTabScreen() {
  const router = useRouter();
  const { theme } = useDesignTheme();
  const { triggerLightImpact } = useHaptics();
  const recentJobs = useHistoryStore((s) => s.recentJobs);

  const [deviceId, setDeviceId] = useState<string>('');
  const [cacheRefreshTick, setCacheRefreshTick] = useState(0);
  const [confirmClearCache, setConfirmClearCache] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getDeviceIdPreview()
      .then((id) => {
        if (active) {
          setDeviceId(id);
        }
      })
      .catch(() => {
        // Keep device ID row non-blocking if secure storage is unavailable in test/SSR
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setCacheRefreshTick((tick) => tick + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  const cacheSummary = useMemo(() => {
    void cacheRefreshTick;
    return calculateLocalCacheSummary(recentJobs);
  }, [cacheRefreshTick, recentJobs]);

  const canClearCache = cacheSummary.bytes > 0 || cacheSummary.cachedFileCount > 0;

  const handleConfirmClearCache = () => {
    purgeLocalCache();
    setCacheRefreshTick((tick) => tick + 1);
    setConfirmClearCache(false);
    triggerLightImpact();
    setToastMessage('Local cache cleared');
  };

  const handleCopyDeviceId = async () => {
    if (!deviceId) return;
    try {
      const outcome = await copyOrShareDeviceId(deviceId);
      triggerLightImpact();
      if (outcome === 'copied') {
        setToastMessage('Device ID copied');
      }
    } catch {
      setToastMessage('Unable to copy Device ID');
    }
  };

  const groupStyle = [
    styles.groupCard,
    {
      backgroundColor: theme.colors.surfaceSecondary,
      borderRadius: theme.radius.lg,
    },
  ];

  return (
    <ScreenContainer>
      <ScrollContainer>
        <ScreenHeader title="Settings" />

        {toastMessage ? (
          <SectionContainer style={{ marginBottom: theme.spacing.md }}>
            <ToastNotification
              visible
              message={toastMessage}
              tone="success"
              onDismiss={() => setToastMessage(null)}
            />
          </SectionContainer>
        ) : null}

        <SectionContainer>
          <SectionHeader title="Appearance" />
          <ThemeSelector />
        </SectionContainer>

        <SectionContainer>
          <SectionHeader title="Storage" />
          <View style={groupStyle}>
            <SettingsRow
              testID="settings-cache-size-row"
              title="Local Cache"
              subtitle={
                cacheSummary.cachedFileCount > 0
                  ? `${cacheSummary.cachedFileCount} downloaded ${cacheSummary.cachedFileCount === 1 ? 'file' : 'files'}`
                  : 'No downloaded files stored locally'
              }
              value={cacheSummary.formattedSize}
              leftIcon={<HardDrive size={18} strokeWidth={1.7} color={theme.colors.textSecondary} />}
            />
            <Divider insetLeft={54} />
            <SettingsRow
              testID="settings-clear-cache-row"
              title="Clear Local Cache"
              destructive
              disabled={!canClearCache}
              onPress={() => setConfirmClearCache(true)}
              leftIcon={
                <Trash2
                  size={18}
                  strokeWidth={1.7}
                  color={canClearCache ? theme.colors.error : theme.colors.textMuted}
                />
              }
            />
          </View>
        </SectionContainer>

        <SectionContainer>
          <SectionHeader title="Privacy & Identity" />
          <View style={groupStyle}>
            <SettingsRow
              title="24-Hour Retention"
              subtitle="Uploaded and converted files auto-delete after 24 hours."
              leftIcon={<Clock size={18} strokeWidth={1.7} color={theme.colors.textSecondary} />}
            />
            <Divider insetLeft={54} />
            <SettingsRow
              testID="settings-device-id-row"
              title="Device ID"
              subtitle={deviceId ? formatDeviceIdShort(deviceId) : 'Initializing...'}
              disabled={!deviceId}
              onPress={() => void handleCopyDeviceId()}
              leftIcon={<ShieldCheck size={18} strokeWidth={1.7} color={theme.colors.textSecondary} />}
              trailing={
                deviceId ? (
                  <Copy size={16} strokeWidth={1.7} color={theme.colors.textSecondary} />
                ) : null
              }
            />
          </View>
        </SectionContainer>

        <SectionContainer>
          <SectionHeader title="Legal & Support" />
          <View style={groupStyle}>
            <SettingsRow
              title="Privacy Policy"
              showChevron
              onPress={() => router.push('/settings/privacy')}
            />
            <Divider insetLeft={16} />
            <SettingsRow
              title="Terms of Service"
              showChevron
              onPress={() => router.push('/settings/terms')}
            />
            <Divider insetLeft={16} />
            <SettingsRow
              title="Help & Support"
              showChevron
              onPress={() => router.push('/settings/support')}
            />
            <Divider insetLeft={16} />
            <SettingsRow
              title="About Convera"
              showChevron
              onPress={() => router.push('/settings/about')}
            />
          </View>
        </SectionContainer>
      </ScrollContainer>

      <ConfirmationDialog
        visible={confirmClearCache}
        title="Clear local cache?"
        message="Removes downloaded files from this device. Conversion history stays intact."
        confirmLabel="Clear Cache"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmClearCache}
        onCancel={() => setConfirmClearCache(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  groupCard: {
    overflow: 'hidden',
    borderWidth: 0,
  },
});
