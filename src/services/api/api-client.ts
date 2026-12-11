import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { AppConfig, buildApiPath, buildApiUrl } from '@/constants/env';
import { signCanonicalRequest } from '@/services/api/hmac';
import { getOrCreateDeviceIdentity } from '@/services/storage/device-identity';
import type {
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  RegisterDeviceResponseDto,
} from '@/types/api';
import { ApiClientError } from '@/utils/error-mapper';

let registrationPromise: Promise<void> | null = null;
let deviceRegistered = false;

function getPlatformValue(): 'ios' | 'android' | 'unknown' {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'unknown';
}

function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !externalSignal?.aborted) {
      throw new ApiClientError({
        code: 'TIMEOUT_ERROR',
        message: 'Request timed out.',
        statusCode: 408,
        isTimeout: true,
      });
    }
    throw new ApiClientError({
      code: 'NETWORK_ERROR',
      message: error instanceof Error ? error.message : 'Network request failed.',
      statusCode: 0,
      isNetworkError: true,
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function parseEnvelopeResponse<T>(response: Response): Promise<T> {
  let payload: ApiSuccessEnvelope<T> | ApiErrorEnvelope | null = null;
  try {
    payload = (await response.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
  } catch {
    if (!response.ok) {
      throw new ApiClientError({
        code: 'INTERNAL_ERROR',
        message: `Request failed with status ${response.status}.`,
        statusCode: response.status,
      });
    }
    throw new ApiClientError({
      code: 'INTERNAL_ERROR',
      message: 'Received invalid JSON response from server.',
      statusCode: response.status,
    });
  }

  if (!response.ok || !payload || payload.success === false) {
    const err = payload && 'error' in payload ? payload.error : undefined;
    throw new ApiClientError({
      code: err?.code ?? 'INTERNAL_ERROR',
      message: err?.message ?? `Request failed (${response.status}).`,
      statusCode: err?.statusCode ?? response.status,
      details: err?.details,
    });
  }

  return payload.data;
}

/**
 * Registers the anonymous device identity once per session (safe across concurrent callers).
 */
export async function ensureDeviceRegistered(force = false): Promise<void> {
  if (deviceRegistered && !force) {
    return;
  }
  if (registrationPromise && !force) {
    return registrationPromise;
  }

  registrationPromise = (async () => {
    const identity = await getOrCreateDeviceIdentity();
    const rawBody = JSON.stringify({
      deviceId: identity.deviceId,
      secretHash: identity.secretHash,
      platform: getPlatformValue(),
      appVersion: getAppVersion(),
    });

    const response = await fetchWithTimeout(
      buildApiUrl('/devices/register'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody,
      },
      AppConfig.requestTimeoutMs,
    );

    await parseEnvelopeResponse<RegisterDeviceResponseDto>(response);
    deviceRegistered = true;
  })().finally(() => {
    registrationPromise = null;
  });

  return registrationPromise;
}

export async function buildSignedDeviceHeaders(params: {
  method: string;
  endpointPath: string;
  rawBody?: string;
}): Promise<Record<string, string>> {
  const identity = await getOrCreateDeviceIdentity();
  const timestamp = String(Date.now());
  const fullPath = buildApiPath(params.endpointPath);
  const signature = signCanonicalRequest({
    method: params.method,
    path: fullPath,
    timestamp,
    rawBody: params.rawBody,
    signingKey: identity.secretHash,
  });

  return {
    'X-Device-Id': identity.deviceId,
    'X-Device-Timestamp': timestamp,
    'X-Device-Signature': signature,
  };
}

export async function apiRequest<T>(
  endpointPath: string,
  options?: {
    method?: 'GET' | 'POST' | 'DELETE' | 'PUT' | 'PATCH';
    body?: unknown;
    headers?: Record<string, string>;
    requiresAuth?: boolean;
    timeoutMs?: number;
    signal?: AbortSignal;
  },
): Promise<T> {
  const method = options?.method ?? 'GET';
  const requiresAuth = options?.requiresAuth ?? true;
  const rawBody = options?.body !== undefined ? JSON.stringify(options.body) : undefined;

  if (requiresAuth) {
    await ensureDeviceRegistered();
  }

  const execute = async (): Promise<Response> => {
    const authHeaders = requiresAuth
      ? await buildSignedDeviceHeaders({ method, endpointPath, rawBody })
      : {};

    return fetchWithTimeout(
      buildApiUrl(endpointPath),
      {
        method,
        headers: {
          ...(rawBody !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...authHeaders,
          ...options?.headers,
        },
        body: rawBody,
        signal: options?.signal,
      },
      options?.timeoutMs ?? AppConfig.requestTimeoutMs,
    );
  };

  let response = await execute();

  // Recover transparently if the server lost DB device state in dev environments
  if (requiresAuth && response.status === 401) {
    deviceRegistered = false;
    await ensureDeviceRegistered(true);
    response = await execute();
  }

  return parseEnvelopeResponse<T>(response);
}

export function resetRegistrationStateForTest(): void {
  deviceRegistered = false;
  registrationPromise = null;
}
