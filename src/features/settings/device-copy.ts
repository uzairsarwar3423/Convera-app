import { Platform, Share } from 'react-native';

export function formatDeviceIdShort(deviceId: string): string {
  const trimmed = deviceId.trim();
  if (trimmed.length <= 16) {
    return trimmed;
  }
  return `${trimmed.slice(0, 8)}...${trimmed.slice(-4)}`;
}

export async function copyOrShareDeviceId(
  deviceId: string,
): Promise<'copied' | 'shared'> {
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(deviceId);
      return 'copied';
    }
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = deviceId;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return 'copied';
    }
  }

  await Share.share({
    message: deviceId,
    title: 'Convera Device ID',
  });
  return 'shared';
}
