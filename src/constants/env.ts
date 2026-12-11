import { Platform } from 'react-native';

export const API_PREFIX = '/api/v1';

export type ConveraAppEnv = 'development' | 'preview' | 'staging' | 'production';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2']);

export function parseAppEnv(raw?: string): ConveraAppEnv {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (
    normalized === 'production' ||
    normalized === 'staging' ||
    normalized === 'preview' ||
    normalized === 'development'
  ) {
    return normalized;
  }
  return 'development';
}

export function validateApiBaseUrl(rawUrl: string | undefined, appEnv: ConveraAppEnv): string {
  const trimmed = (rawUrl ?? '').trim().replace(/\/+$/, '');
  const strippedPrefix = trimmed.endsWith(API_PREFIX)
    ? trimmed.slice(0, -API_PREFIX.length)
    : trimmed;

  const isStrictRemoteEnv = appEnv === 'production' || appEnv === 'staging';

  if (!strippedPrefix) {
    if (isStrictRemoteEnv) {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL is required when EXPO_PUBLIC_APP_ENV="${appEnv}".`,
      );
    }
    return '';
  }

  let parsed: URL;
  try {
    parsed = new URL(strippedPrefix);
  } catch {
    throw new Error(`Invalid EXPO_PUBLIC_API_BASE_URL "${strippedPrefix}". Expected a full origin URL.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Unsupported EXPO_PUBLIC_API_BASE_URL protocol "${parsed.protocol}". Use http:// or https://.`,
    );
  }

  if (isStrictRemoteEnv) {
    if (parsed.protocol !== 'https:') {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL must use https:// for "${appEnv}" builds (received "${strippedPrefix}").`,
      );
    }
    if (LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
      throw new Error(
        `EXPO_PUBLIC_API_BASE_URL cannot target loopback or emulator host "${parsed.hostname}" in "${appEnv}".`,
      );
    }
  }

  return strippedPrefix;
}

export function resolveApiOrigin(options?: {
  rawUrl?: string;
  rawEnv?: string;
  platformOS?: string;
  isDev?: boolean;
}): string {
  const appEnv = parseAppEnv(options?.rawEnv ?? process.env.EXPO_PUBLIC_APP_ENV);
  const validated = validateApiBaseUrl(
    options?.rawUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL,
    appEnv,
  );

  if (validated) {
    return validated;
  }

  const os = options?.platformOS ?? Platform.OS;
  const devFlag =
    options?.isDev ?? (typeof __DEV__ !== 'undefined' ? __DEV__ : false);

  if (os === 'android' && devFlag) {
    return 'http://10.0.2.2:3023';
  }
  return 'http://localhost:3023';
}

const resolvedAppEnv = parseAppEnv(process.env.EXPO_PUBLIC_APP_ENV);

export const AppConfig = {
  appEnv: resolvedAppEnv,
  apiOrigin: resolveApiOrigin(),
  apiBasePath: API_PREFIX,
  socketNamespace: '/jobs',
  requestTimeoutMs: 45_000,
  uploadTimeoutMs: 120_000,
  downloadTimeoutMs: 120_000,
} as const;

export function buildApiPath(endpointPath: string): string {
  const normalized = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  if (normalized.startsWith(`${API_PREFIX}/`) || normalized === API_PREFIX) {
    return normalized;
  }
  return `${API_PREFIX}${normalized}`;
}

export function buildApiUrl(endpointPath: string): string {
  return `${AppConfig.apiOrigin}${buildApiPath(endpointPath)}`;
}
