import { act, renderHook } from '@testing-library/react-native';

import { useConversionSubmission } from '@/features/conversion/useConversionSubmission';
import { useHistoryStore } from '@/features/history/history.store';
import { getToolById } from '@/features/tools/registry';
import { ConveraApi } from '@/services/api/convera-api';
import * as Transfer from '@/services/files/file-transfer';
import { ApiClientError } from '@/utils/error-mapper';

describe('Phase 6 useConversionSubmission Upload & Job Pipeline', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useHistoryStore.setState({ recentJobs: [], toolUsageCounts: {} });
  });

  it('uploads multiple files sequentially with progress, creates job, and records real history & usage', async () => {
    const mergeTool = getToolById('merge-pdf')!;
    const uploadSpy = jest
      .spyOn(Transfer, 'uploadInputFile')
      .mockImplementation(async ({ file, onProgress }) => {
        onProgress?.({ bytesSent: 500, totalBytes: 1000 });
        onProgress?.({ bytesSent: 1000, totalBytes: 1000 });
        return {
          fileId: `uploaded-${file.id}`,
          originalFilename: file.name,
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1000,
          expiresAt: '2026-12-07T00:00:00.000Z',
        };
      });

    const createJobSpy = jest.spyOn(ConveraApi, 'createJob').mockResolvedValueOnce({
      jobId: 'job-merge-123',
      toolId: 'merge-pdf',
      status: 'queued',
      currentStage: 'queued',
      queuedAt: '2026-12-06T12:00:00.000Z',
    });

    const { result } = await renderHook(() => useConversionSubmission(mergeTool));

    let createdJob: Awaited<ReturnType<typeof result.current.submitConversion>> = null;
    await act(async () => {
      createdJob = await result.current.submitConversion(
        [
          {
            id: 'a',
            uri: 'file:///a.pdf',
            name: 'a.pdf',
            extension: '.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1000,
          },
          {
            id: 'b',
            uri: 'file:///b.pdf',
            name: 'b.pdf',
            extension: '.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1000,
          },
        ],
        { outputFilename: 'Combined' },
      );
    });

    expect(createdJob).not.toBeNull();
    expect(uploadSpy).toHaveBeenCalledTimes(2);
    expect(createJobSpy).toHaveBeenCalledWith(
      {
        toolId: 'merge-pdf',
        inputFileIds: ['uploaded-a', 'uploaded-b'],
        options: { outputFilename: 'Combined' },
      },
      expect.stringMatching(/^[0-9a-f-]{36}$/i),
    );

    const history = useHistoryStore.getState();
    expect(history.recentJobs).toHaveLength(1);
    expect(history.recentJobs[0]?.jobId).toBe('job-merge-123');
    expect(history.toolUsageCounts['merge-pdf']).toBe(1);
  });

  it('surfaces mapped upload error without inserting fake history records', async () => {
    const wordTool = getToolById('word-to-pdf')!;
    jest.spyOn(Transfer, 'uploadInputFile').mockRejectedValueOnce(
      new ApiClientError({
        code: 'ENCRYPTED_INPUT_UNSUPPORTED',
        message: 'Encrypted',
        statusCode: 400,
      }),
    );

    const { result } = await renderHook(() => useConversionSubmission(wordTool));

    let createdJob: Awaited<ReturnType<typeof result.current.submitConversion>> = null;
    await act(async () => {
      createdJob = await result.current.submitConversion(
        [
          {
            id: 'w1',
            uri: 'file:///locked.docx',
            name: 'locked.docx',
            extension: '.docx',
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            sizeBytes: 1024,
          },
        ],
        {},
      );
    });

    expect(createdJob).toBeNull();
    expect(result.current.submitError).toContain('password-protected');
    expect(useHistoryStore.getState().recentJobs).toHaveLength(0);
  });

  it('pre-uploads files immediately on selection and skips re-upload on Convert submit', async () => {
    const pdfToWord = getToolById('pdf-to-word')!;
    const uploadSpy = jest
      .spyOn(Transfer, 'uploadInputFile')
      .mockImplementation(async ({ file, onProgress }) => {
        onProgress?.({ bytesSent: 600, totalBytes: 1200 });
        onProgress?.({ bytesSent: 1200, totalBytes: 1200 });
        return {
          fileId: `pre-${file.id}`,
          originalFilename: file.name,
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1200,
          expiresAt: '2026-12-09T12:00:00.000Z',
        };
      });

    const createJobSpy = jest.spyOn(ConveraApi, 'createJob').mockResolvedValueOnce({
      jobId: 'job-fast-1',
      toolId: 'pdf-to-word',
      status: 'queued',
      currentStage: 'queued',
      queuedAt: '2026-12-09T00:00:00.000Z',
    });

    const picked = {
      id: 'doc-1',
      uri: 'file:///report.pdf',
      name: 'report.pdf',
      extension: '.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1200,
    };

    const { result } = await renderHook(() => useConversionSubmission(pdfToWord));

    await act(async () => {
      result.current.preUploadFiles([picked], true);
    });

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(result.current.preUploadStates['doc-1']?.status).toBe('uploaded');
    expect(result.current.preUploadStates['doc-1']?.uploadedFileId).toBe('pre-doc-1');

    await act(async () => {
      await result.current.submitConversion([picked], {});
    });

    // Must reuse pre-uploaded asset cleanly without calling uploadInputFile again
    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(createJobSpy).toHaveBeenCalledWith(
      {
        toolId: 'pdf-to-word',
        inputFileIds: ['pre-doc-1'],
        options: {},
      },
      expect.any(String),
    );
  });
});
