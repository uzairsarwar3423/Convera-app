import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { useHistoryStore } from '@/features/history/history.store';
import { ConveraApi } from '@/services/api/convera-api';
import { jobSocketManager } from '@/services/realtime/socket-manager';
import { ApiClientError } from '@/utils/error-mapper';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    back: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ jobId: 'job-preview-1' }),
}));

import JobDetailScreen from '@/app/jobs/[jobId]';

function renderJobScreen() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <QueryClientProvider client={qc}>
        <DesignThemeProvider initialMode="light">
          <JobDetailScreen />
        </DesignThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('In-App File Preview Flow', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useHistoryStore.setState({ recentJobs: [], toolUsageCounts: {} });
    jest.spyOn(jobSocketManager, 'getStatus').mockReturnValue('connected');
    jest.spyOn(jobSocketManager, 'onStatusChange').mockImplementation((listener) => {
      listener('connected');
      return () => undefined;
    });
    jest.spyOn(jobSocketManager, 'subscribeToJob').mockReturnValue(() => undefined);
  });

  it('opens in-app preview modal from DownloadFileCard eye icon button and renders pages', async () => {
    jest.spyOn(ConveraApi, 'getJob').mockResolvedValue({
      jobId: 'job-preview-1',
      toolId: 'pdf-to-word',
      status: 'completed',
      currentStage: 'completed',
      originalFilename: 'Report.pdf',
      inputSizeBytes: 120_000,
      outputFilename: 'Report.docx',
      outputSizeBytes: 98_000,
      retryCount: 0,
      processingDurationMs: 1400,
      createdAt: '2026-12-10T12:00:00.000Z',
      expiresAt: '2026-12-11T12:00:00.000Z',
      isExpired: false,
    });

    const previewSpy = jest.spyOn(ConveraApi, 'getJobPreview').mockResolvedValue({
      jobId: 'job-preview-1',
      outputFilename: 'Report.docx',
      extension: '.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      sizeBytes: 98_000,
      kind: 'pages',
      pageCount: 2,
      totalPages: 2,
      truncated: false,
      pages: [
        { pageNumber: 1, url: 'https://example.com/p1.webp', width: 800, height: 1100 },
        { pageNumber: 2, url: 'https://example.com/p2.webp', width: 800, height: 1100 },
      ],
      expiresAt: '2026-12-10T12:15:00.000Z',
    });

    await renderJobScreen();

    const previewBtn = await screen.findByTestId('download-card-preview');
    await act(async () => {
      fireEvent.press(previewBtn);
    });

    await waitFor(() => {
      expect(previewSpy).toHaveBeenCalled();
      expect(screen.getByText('DOCX · Page 1 of 2')).toBeTruthy();
      expect(screen.getByTestId('preview-zoom-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(screen.getByTestId('preview-close-button'));
    });
  }, 15_000);

  it('prompts inline for password when previewing a protected PDF', async () => {
    jest.spyOn(ConveraApi, 'getJob').mockResolvedValue({
      jobId: 'job-preview-1',
      toolId: 'protect-pdf',
      status: 'completed',
      currentStage: 'completed',
      originalFilename: 'Secret.pdf',
      inputSizeBytes: 50_000,
      outputFilename: 'Secret_protected.pdf',
      outputSizeBytes: 52_000,
      retryCount: 0,
      processingDurationMs: 500,
      createdAt: '2026-12-10T12:00:00.000Z',
      expiresAt: '2026-12-11T12:00:00.000Z',
      isExpired: false,
    });

    const previewSpy = jest
      .spyOn(ConveraApi, 'getJobPreview')
      .mockRejectedValueOnce(
        new ApiClientError({
          code: 'PASSWORD_REQUIRED',
          message: 'Password required.',
          statusCode: 422,
        }),
      )
      .mockResolvedValueOnce({
        jobId: 'job-preview-1',
        outputFilename: 'Secret_protected.pdf',
        extension: '.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 52_000,
        kind: 'pages',
        pageCount: 1,
        totalPages: 1,
        truncated: false,
        pages: [
          { pageNumber: 1, url: 'https://example.com/unlocked.webp', width: 800, height: 1100 },
        ],
        expiresAt: '2026-12-10T12:15:00.000Z',
      });

    await renderJobScreen();

    const previewBtn = await screen.findByTestId('download-card-preview');
    await act(async () => {
      fireEvent.press(previewBtn);
    });

    const pwdInput = await screen.findByTestId('preview-password-input');
    await act(async () => {
      fireEvent.changeText(pwdInput, 'my-secret');
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Unlock Preview'));
    });

    await waitFor(() => {
      expect(previewSpy).toHaveBeenLastCalledWith(
        'job-preview-1',
        { password: 'my-secret', fromPage: 1, toPage: 10 },
        expect.anything(),
      );
      expect(screen.getByText('PDF · Page 1 of 1')).toBeTruthy();
    });
  }, 15_000);
});
