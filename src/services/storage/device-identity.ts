import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { bytesToHex, sha256Bytes } from '@/services/api/hmac';

const KEY_DEVICE_ID = 'convera_device_id';
const KEY_SECRET_HASH = 'convera_device_secret_hash';

export interface DeviceIdentity {
  deviceId: string;
  secretHash: string;
}

let memoryIdentity: DeviceIdentity | null = null;

async function readSecureValue(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function writeSecureValue(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

function generateSecretHashHex(): string {
  try {
    const entropy = Crypto.getRandomBytes(32);
    return bytesToHex(sha256Bytes(entropy));
  } catch {
    const fallback = `${Crypto.randomUUID()}-${Date.now()}-${Math.random()}`;
    return bytesToHex(sha256Bytes(new TextEncoder().encode(fallback)));
  }
}

/**
 * Reads or initializes the device's persistent anonymous cryptographic identity.
 */
export async function getOrCreateDeviceIdentity(): Promise<DeviceIdentity> {
  if (memoryIdentity) {
    return memoryIdentity;
  }

  const existingId = await readSecureValue(KEY_DEVICE_ID);
  const existingSecretHash = await readSecureValue(KEY_SECRET_HASH);

  if (existingId && existingSecretHash && /^[0-9a-f]{64}$/i.test(existingSecretHash)) {
    memoryIdentity = {
      deviceId: existingId,
      secretHash: existingSecretHash.toLowerCase(),
    };
    return memoryIdentity;
  }

  const nextIdentity: DeviceIdentity = {
    deviceId: Crypto.randomUUID(),
    secretHash: generateSecretHashHex(),
  };

  await writeSecureValue(KEY_DEVICE_ID, nextIdentity.deviceId);
  await writeSecureValue(KEY_SECRET_HASH, nextIdentity.secretHash);
  memoryIdentity = nextIdentity;
  return nextIdentity;
}

export async function getDeviceIdPreview(): Promise<string> {
  const identity = await getOrCreateDeviceIdentity();
  return identity.deviceId;
}

export function resetInMemoryIdentityForTest(): void {
  memoryIdentity = null;
}
