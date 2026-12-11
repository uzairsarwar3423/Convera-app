import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';

import { useHistoryStore } from '@/features/history/history.store';
import type { ToolMetadata } from '@/features/tools/registry';
import { ConveraApi } from '@/services/api/convera-api';
import { uploadInputFile } from '@/services/files/file-transfer';
import type { CreateJobResponseDto, UploadedAssetDto } from '@/types/api';
import { mapErrorToUserMessage } from '@/utils/error-mapper';
import type { PickedLocalFile } from '@/utils/file-validation';

export interface ActiveUploadProgress {
  fileIndex: number;
  totalFiles: number;
  filename: string;
  bytesSent: number;
  totalBytes: number;
}

export interface FilePreUploadState {
  status: 'idle' | 'uploading' | 'uploaded' | 'error';
  bytesSent: number;
  totalBytes: number;
  uploadedFileId?: string;
  errorMessage?: string;
}

export function useConversionSubmission(tool: ToolMetadata) {
  const upsertJob = useHistoryStore((s) => s.upsertJob);
  const recordToolUsage = useHistoryStore((s) => s.recordToolUsage);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<ActiveUploadProgress | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [preUploadStates, setPreUploadStates] = useState<Record<string, FilePreUploadState>>({});

  const abortControllerRef = useRef<AbortController | null>(null);
  const fileAbortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const fileUploadPromisesRef = useRef<Map<string, Promise<UploadedAssetDto>>>(new Map());
  const uploadedAssetsRef = useRef<Map<string, UploadedAssetDto>>(new Map());
  const pendingSubmissionKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const cancelAllPreUploads = useCallback(() => {
    for (const controller of fileAbortControllersRef.current.values()) {
      controller.abort();
    }
    fileAbortControllersRef.current.clear();
    fileUploadPromisesRef.current.clear();
    uploadedAssetsRef.current.clear();
    setPreUploadStates({});
  }, []);

  useEffect(() => {
    const masterAbort = abortControllerRef;
    const controllers = fileAbortControllersRef.current;
    const promises = fileUploadPromisesRef.current;
    return () => {
      masterAbort.current?.abort();
      for (const controller of controllers.values()) {
        controller.abort();
      }
      controllers.clear();
      promises.clear();
    };
  }, []);

  const cancelUpload = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    for (const controller of fileAbortControllersRef.current.values()) {
      controller.abort();
    }
    fileAbortControllersRef.current.clear();
    fileUploadPromisesRef.current.clear();
    setIsSubmitting(false);
    setUploadProgress(null);
  }, []);

  const clearError = useCallback(() => {
    setSubmitError(null);
  }, []);

  const startSinglePreUpload = useCallback(
    (file: PickedLocalFile): Promise<UploadedAssetDto> => {
      const cachedAsset = uploadedAssetsRef.current.get(file.id);
      if (cachedAsset) {
        return Promise.resolve(cachedAsset);
      }

      const existingPromise = fileUploadPromisesRef.current.get(file.id);
      if (existingPromise) {
        return existingPromise;
      }

      const controller = new AbortController();
      fileAbortControllersRef.current.set(file.id, controller);

      setPreUploadStates((prev) => ({
        ...prev,
        [file.id]: {
          status: 'uploading',
          bytesSent: 0,
          totalBytes: file.sizeBytes ?? 0,
        },
      }));

      const uploadPromise = uploadInputFile({
        file,
        toolId: tool.id,
        signal: controller.signal,
        onProgress: (progress) => {
          if (controller.signal.aborted) return;
          setPreUploadStates((prev) => ({
            ...prev,
            [file.id]: {
              status: 'uploading',
              bytesSent: progress.bytesSent,
              totalBytes: progress.totalBytes,
            },
          }));
        },
      })
        .then((uploaded) => {
          uploadedAssetsRef.current.set(file.id, uploaded);
          setPreUploadStates((prev) => ({
            ...prev,
            [file.id]: {
              status: 'uploaded',
              bytesSent: uploaded.sizeBytes || file.sizeBytes || 1,
              totalBytes: uploaded.sizeBytes || file.sizeBytes || 1,
              uploadedFileId: uploaded.fileId,
            },
          }));
          return uploaded;
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            setPreUploadStates((prev) => ({
              ...prev,
              [file.id]: {
                status: 'error',
                bytesSent: 0,
                totalBytes: file.sizeBytes ?? 0,
                errorMessage: mapErrorToUserMessage(error),
              },
            }));
          }
          throw error;
        })
        .finally(() => {
          fileAbortControllersRef.current.delete(file.id);
          fileUploadPromisesRef.current.delete(file.id);
        });

      fileUploadPromisesRef.current.set(file.id, uploadPromise);
      return uploadPromise;
    },
    [tool.id],
  );

  const preUploadFiles = useCallback(
    (files: readonly PickedLocalFile[], replaceExisting = false) => {
      if (replaceExisting) {
        const nextIds = new Set(files.map((item) => item.id));
        for (const [id, controller] of fileAbortControllersRef.current.entries()) {
          if (!nextIds.has(id)) {
            controller.abort();
            fileAbortControllersRef.current.delete(id);
            fileUploadPromisesRef.current.delete(id);
          }
        }
        for (const id of Array.from(uploadedAssetsRef.current.keys())) {
          if (!nextIds.has(id)) {
            uploadedAssetsRef.current.delete(id);
          }
        }
        setPreUploadStates((prev) => {
          const retained: Record<string, FilePreUploadState> = {};
          for (const id of nextIds) {
            if (prev[id]) retained[id] = prev[id];
          }
          return retained;
        });
      }

      for (const file of files) {
        if (!uploadedAssetsRef.current.has(file.id) && !fileUploadPromisesRef.current.has(file.id)) {
          void startSinglePreUpload(file).catch(() => undefined);
        }
      }
    },
    [startSinglePreUpload],
  );

  const removePreUploadedFile = useCallback((fileId: string) => {
    const controller = fileAbortControllersRef.current.get(fileId);
    if (controller) {
      controller.abort();
      fileAbortControllersRef.current.delete(fileId);
    }
    fileUploadPromisesRef.current.delete(fileId);
    uploadedAssetsRef.current.delete(fileId);
    setPreUploadStates((prev) => {
      if (!(fileId in prev)) return prev;
      const next = { ...prev };
      delete next[fileId];
      return next;
    });
  }, []);

  const retryPreUpload = useCallback(
    (file: PickedLocalFile) => {
      uploadedAssetsRef.current.delete(file.id);
      void startSinglePreUpload(file).catch(() => undefined);
    },
    [startSinglePreUpload],
  );

  const isPreUploading = useMemo(
    () => Object.values(preUploadStates).some((item) => item.status === 'uploading'),
    [preUploadStates],
  );

  const submitConversion = useCallback(
    async (
      files: readonly PickedLocalFile[],
      backendOptions: Record<string, unknown>,
    ): Promise<CreateJobResponseDto | null> => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        const uploadedIds: string[] = [];

        for (let i = 0; i < files.length; i += 1) {
          const file = files[i]!;
          const cachedAsset = uploadedAssetsRef.current.get(file.id);
          if (cachedAsset) {
            uploadedIds.push(cachedAsset.fileId);
            continue;
          }

          const inFlightPromise = fileUploadPromisesRef.current.get(file.id);
          if (inFlightPromise) {
            setUploadProgress({
              fileIndex: i,
              totalFiles: files.length,
              filename: file.name,
              bytesSent: preUploadStates[file.id]?.bytesSent ?? 0,
              totalBytes: preUploadStates[file.id]?.totalBytes ?? (file.sizeBytes ?? 0),
            });
            const awaitedAsset = await inFlightPromise;
            uploadedIds.push(awaitedAsset.fileId);
            continue;
          }

          setUploadProgress({
            fileIndex: i,
            totalFiles: files.length,
            filename: file.name,
            bytesSent: 0,
            totalBytes: file.sizeBytes ?? 0,
          });

          const uploaded = await uploadInputFile({
            file,
            toolId: tool.id,
            signal: controller.signal,
            onProgress: (progress) => {
              setUploadProgress({
                fileIndex: i,
                totalFiles: files.length,
                filename: file.name,
                bytesSent: progress.bytesSent,
                totalBytes: progress.totalBytes,
              });
            },
          });

          uploadedAssetsRef.current.set(file.id, uploaded);
          uploadedIds.push(uploaded.fileId);
        }

        const signature = `${tool.id}:${uploadedIds.join(',')}:${JSON.stringify(backendOptions)}`;
        if (pendingSubmissionKeyRef.current?.signature !== signature) {
          pendingSubmissionKeyRef.current = {
            signature,
            key: Crypto.randomUUID(),
          };
        }
        const idempotencyKey = pendingSubmissionKeyRef.current.key;
        const created = await ConveraApi.createJob(
          {
            toolId: tool.id,
            inputFileIds: uploadedIds,
            options: backendOptions,
          },
          idempotencyKey,
        );
        pendingSubmissionKeyRef.current = null;

        upsertJob({
          jobId: created.jobId,
          toolId: tool.id,
          toolName: tool.name,
          formatPair: tool.formatPair,
          originalFilename: files[0]?.name ?? 'Document',
          outputExtension: tool.outputExtension,
          status: created.status,
          createdAt: created.queuedAt || new Date().toISOString(),
        });
        recordToolUsage(tool.id);

        return created;
      } catch (error) {
        if (!controller.signal.aborted) {
          setSubmitError(mapErrorToUserMessage(error));
        }
        return null;
      } finally {
        abortControllerRef.current = null;
        setIsSubmitting(false);
        setUploadProgress(null);
      }
    },
    [
      preUploadStates,
      recordToolUsage,
      tool.formatPair,
      tool.id,
      tool.name,
      tool.outputExtension,
      upsertJob,
    ],
  );

  return {
    isSubmitting,
    isPreUploading,
    uploadProgress,
    preUploadStates,
    submitError,
    preUploadFiles,
    removePreUploadedFile,
    cancelAllPreUploads,
    retryPreUpload,
    submitConversion,
    cancelUpload,
    clearError,
  };
}
