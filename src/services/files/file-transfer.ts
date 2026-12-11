import { Directory, File, Paths, UploadTask, UploadType } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { AppConfig, buildApiUrl } from '@/constants/env';
import { buildSignedDeviceHeaders, ensureDeviceRegistered } from '@/services/api/api-client';
import type { ApiErrorEnvelope, ApiSuccessEnvelope, UploadedAssetDto } from '@/types/api';
import { ApiClientError } from '@/utils/error-mapper';
import type { PickedLocalFile } from '@/utils/file-validation';

export interface UploadFileProgress {
  bytesSent: number;
  totalBytes: number;
}

export interface DownloadFileProgress {
  bytesWritten: number;
  totalBytes: number;
}

function parseUploadEnvelope(rawText: string, status: number): UploadedAssetDto {
  let parsed: ApiSuccessEnvelope<UploadedAssetDto> | ApiErrorEnvelope | null = null;
  try {
    parsed = JSON.parse(rawText) as ApiSuccessEnvelope<UploadedAssetDto> | ApiErrorEnvelope;
  } catch {
    throw new ApiClientError({
      code: 'INTERNAL_ERROR',
      message: `Upload failed with status ${status}.`,
      statusCode: status,
    });
  }

  if (status < 200 || status >= 300 || !parsed || parsed.success === false) {
    const err = parsed && 'error' in parsed ? parsed.error : undefined;
    throw new ApiClientError({
      code: err?.code ?? 'INTERNAL_ERROR',
      message: err?.message ?? `Upload failed (${status}).`,
      statusCode: err?.statusCode ?? status,
      details: err?.details,
    });
  }

  return parsed.data;
}

async function uploadViaXhrWeb(params: {
  file: PickedLocalFile;
  toolId: string;
  headers: Record<string, string>;
  onProgress?: (progress: UploadFileProgress) => void;
  signal?: AbortSignal;
}): Promise<UploadedAssetDto> {
  const response = await fetch(params.file.uri);
  const blob = await response.blob();
  const formData = new FormData();
  formData.append('toolId', params.toolId);
  formData.append('file', blob, params.file.name);

  return new Promise<UploadedAssetDto>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildApiUrl('/uploads'));
    xhr.timeout = AppConfig.uploadTimeoutMs;

    for (const [k, v] of Object.entries(params.headers)) {
      xhr.setRequestHeader(k, v);
    }

    const abortHandler = () => {
      xhr.abort();
      reject(
        new ApiClientError({
          code: 'CANCELLED',
          message: 'Upload cancelled.',
          statusCode: 0,
        }),
      );
    };
    params.signal?.addEventListener('abort', abortHandler, { once: true });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        params.onProgress?.({ bytesSent: evt.loaded, totalBytes: evt.total });
      }
    };

    xhr.onload = () => {
      params.signal?.removeEventListener('abort', abortHandler);
      try {
        resolve(parseUploadEnvelope(xhr.responseText, xhr.status));
      } catch (error) {
        reject(error);
      }
    };

    xhr.onerror = () => {
      params.signal?.removeEventListener('abort', abortHandler);
      reject(
        new ApiClientError({
          code: 'NETWORK_ERROR',
          message: 'Upload failed due to a network error.',
          statusCode: 0,
          isNetworkError: true,
        }),
      );
    };

    xhr.ontimeout = () => {
      params.signal?.removeEventListener('abort', abortHandler);
      reject(
        new ApiClientError({
          code: 'TIMEOUT_ERROR',
          message: 'Upload timed out.',
          statusCode: 408,
          isTimeout: true,
        }),
      );
    };

    xhr.send(formData);
  });
}

/**
 * Streams an input file via multipart/form-data to POST /api/v1/uploads with genuine byte progress.
 */
export async function uploadInputFile(params: {
  file: PickedLocalFile;
  toolId: string;
  onProgress?: (progress: UploadFileProgress) => void;
  signal?: AbortSignal;
}): Promise<UploadedAssetDto> {
  await ensureDeviceRegistered();

  // Backend DeviceHmacGuard hashes empty buffer for multipart/form-data requests
  const headers = await buildSignedDeviceHeaders({
    method: 'POST',
    endpointPath: '/uploads',
    rawBody: '',
  });

  if (Platform.OS === 'web') {
    return uploadViaXhrWeb({ ...params, headers });
  }

  const localFile = new File(params.file.uri);
  const task = new UploadTask(localFile, buildApiUrl('/uploads'), {
    httpMethod: 'POST',
    uploadType: UploadType.MULTIPART,
    fieldName: 'file',
    mimeType: params.file.mimeType || 'application/octet-stream',
    parameters: {
      toolId: params.toolId,
    },
    headers,
    onProgress: (progress) => {
      params.onProgress?.({
        bytesSent: progress.bytesSent,
        totalBytes: progress.totalBytes,
      });
    },
    signal: params.signal,
  });

  const result = await task.uploadAsync();
  return parseUploadEnvelope(result.body, result.status);
}

export function getOutputsRootDirectory(): Directory {
  return new Directory(Paths.document, 'convera', 'outputs');
}

export async function downloadOutputFile(params: {
  downloadUrl: string;
  jobId: string;
  outputFilename: string;
  onProgress?: (progress: DownloadFileProgress) => void;
  signal?: AbortSignal;
}): Promise<string> {
  if (Platform.OS === 'web') {
    const anchor = document.createElement('a');
    anchor.href = params.downloadUrl;
    anchor.download = params.outputFilename;
    anchor.target = '_blank';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return params.downloadUrl;
  }

  const jobDir = new Directory(getOutputsRootDirectory(), params.jobId);
  if (!jobDir.exists) {
    jobDir.create({ intermediates: true, idempotent: true });
  }

  const destination = new File(jobDir, params.outputFilename);
  const saved = await File.downloadFileAsync(params.downloadUrl, destination, {
    idempotent: true,
    onProgress: params.onProgress,
    signal: params.signal,
  });

  return saved.uri;
}

export async function shareOutputFile(localUri: string, mimeType?: string): Promise<void> {
  if (Platform.OS === 'web') {
    window.open(localUri, '_blank', 'noopener,noreferrer');
    return;
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Native file sharing is not available on this device.');
  }

  await Sharing.shareAsync(localUri, {
    mimeType: mimeType || 'application/octet-stream',
  });
}

function measureDirectoryBytes(dir: Directory): number {
  if (!dir.exists) return 0;
  let total = 0;
  for (const entry of dir.list()) {
    if (entry instanceof Directory) {
      total += measureDirectoryBytes(entry);
    } else if (typeof entry.size === 'number') {
      total += entry.size;
    }
  }
  return total;
}

export function getLocalCacheSizeBytes(): number {
  if (Platform.OS === 'web') {
    return 0;
  }
  try {
    return measureDirectoryBytes(getOutputsRootDirectory());
  } catch {
    return 0;
  }
}

export function purgeLocalOutputsCache(): void {
  if (Platform.OS === 'web') {
    return;
  }
  const root = getOutputsRootDirectory();
  if (root.exists) {
    root.delete();
  }
}

export function deleteLocalJobFiles(jobId: string): void {
  if (Platform.OS === 'web' || !jobId) {
    return;
  }
  try {
    const jobDir = new Directory(getOutputsRootDirectory(), jobId);
    if (jobDir.exists) {
      jobDir.delete();
    }
  } catch {
    // Ignore local cleanup failure if directory was already evicted
  }
}
