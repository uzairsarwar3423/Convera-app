import { useCallback } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Restrained cross-platform haptic triggers guarded against unsupported targets.
 */
export function useHaptics() {
  const triggerSelection = useCallback(() => {
    if (Platform.OS === 'web') return;
    void Haptics.selectionAsync().catch(() => undefined);
  }, []);

  const triggerLightImpact = useCallback(() => {
    if (Platform.OS === 'web') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  }, []);

  const triggerSuccess = useCallback(() => {
    if (Platform.OS === 'web') return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, []);

  return {
    triggerSelection,
    triggerLightImpact,
    triggerSuccess,
  };
}
