import React from 'react';
import { AppState } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { useHistoryStore } from '@/features/history/history.store';
import { ConveraApi } from '@/services/api/convera-api';
import * as Transfer from '@/services/files/file-transfer';
import {
  jobSocketManager,
  type JobSocketHandlers,
} from '@/services/realtime/socket-manager';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const mockReplace = jest.fn();
let mockJobIdParam: string | undefined = 'job-100';

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    back: jest.fn(),
    replace: mockReplace,
    push: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ jobId: mockJobIdParam }),
}));

import { LiveConversionDialog } from '@/features/jobs/LiveConversionDialog';
import JobDetailScreen from '@/app/jobs/[jobId]';

function renderJobScreen() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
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

describe('Phase 7 Conversion Processing & Real-Time Job Lifecycle', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockJobIdParam = 'job-100';
    useHistoryStore.setState({ recentJobs: [], toolUsageCounts: {} });
  });

  it('tracks live Socket.IO stage -> completion, shows compression savings, and downloads/shares output', async () => {
    let capturedHandlers: JobSocketHandlers | undefined;
    jest.spyOn(jobSocketManager, 'getStatus').mockReturnValue('connected');
    jest.spyOn(jobSocketManager, 'onStatusChange').mockImplementation((listener) => {
      listener('connected');
      return () => undefined;
    });
    jest.spyOn(jobSocketManager, 'subscribeToJob').mockImplementation((_jobId, handlers) => {
      capturedHandlers = handlers;
      return () => undefined;
    });

    const getJobSpy = jest.spyOn(ConveraApi, 'getJob').mockResolvedValue({
      jobId: 'job-100',
      toolId: 'compress-pdf',
      status: 'processing',
      currentStage: 'preparing',
      originalFilename: 'Deck.pdf',
      inputSizeBytes: 1_000_000,
      retryCount: 0,
      createdAt: '2026-12-06T12:00:00.000Z',
      expiresAt: '2026-12-07T12:00:00.000Z',
      isExpired: false,
    });

    jest.spyOn(ConveraApi, 'getDownloadInfo').mockResolvedValue({
      downloadUrl: 'https://example.com/signed.pdf',
      outputFilename: 'Deck_compressed.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 400_000,
      expiresAt: '2026-12-06T12:15:00.000Z',
    });
    jest
      .spyOn(Transfer, 'downloadOutputFile')
      .mockResolvedValue('file:///docs/convera/outputs/job-100/Deck_compressed.pdf');
    const shareSpy = jest.spyOn(Transfer, 'shareOutputFile').mockResolvedValue(undefined);

    await renderJobScreen();
    expect(await screen.findByText('Preparing file...')).toBeTruthy();
    expect(screen.getByTestId('live-conversion-percent')).toBeTruthy();
    expect(screen.queryByText('Queued')).toBeNull();
    expect(screen.queryByText('Live')).toBeNull();

    await act(async () => {
      capturedHandlers?.onStage?.({
        jobId: 'job-100',
        stage: 'compressing',
        message: 'Optimizing embedded PDF images...',
      });
    });
    expect(screen.getByText('Optimizing embedded PDF images...')).toBeTruthy();

    getJobSpy.mockResolvedValue({
      jobId: 'job-100',
      toolId: 'compress-pdf',
      status: 'completed',
      currentStage: 'completed',
      originalFilename: 'Deck.pdf',
      inputSizeBytes: 1_000_000,
      outputFilename: 'Deck_compressed.pdf',
      outputSizeBytes: 400_000,
      processingDurationMs: 2400,
      retryCount: 0,
      createdAt: '2026-12-06T12:00:00.000Z',
      completedAt: '2026-12-06T12:00:02.400Z',
      expiresAt: '2026-12-07T12:00:00.000Z',
      isExpired: false,
    });

    await act(async () => {
      capturedHandlers?.onCompleted?.({
        jobId: 'job-100',
        stage: 'completed',
        outputFilename: 'Deck_compressed.pdf',
        outputSizeBytes: 400_000,
        processingDurationMs: 2400,
      });
    });

    expect(await screen.findByText('Ready')).toBeTruthy();
    expect(screen.getByText('60% smaller')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Download & Save' }));
    await waitFor(() =>
      expect(useHistoryStore.getState().recentJobs[0]?.localFileUri).toContain('Deck_compressed.pdf'),
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Share File' }));
    await waitFor(() => expect(shareSpy).toHaveBeenCalled());
  });

  it('activates polling fallback when disconnected, reconciles on AppState active, and handles Cancel/Retry', async () => {
    jest.useFakeTimers();

    let appStateHandler: ((nextState: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_evt: string, cb: (state: string) => void) => {
      appStateHandler = cb;
      return { remove: jest.fn() };
    }) as never);

    jest.spyOn(jobSocketManager, 'getStatus').mockReturnValue('disconnected');
    jest.spyOn(jobSocketManager, 'onStatusChange').mockImplementation((listener) => {
      listener('disconnected');
      return () => undefined;
    });
    jest.spyOn(jobSocketManager, 'subscribeToJob').mockReturnValue(() => undefined);
    const resubscribeSpy = jest.spyOn(jobSocketManager, 'resubscribeJob').mockImplementation(() => undefined);

    const getJobSpy = jest.spyOn(ConveraApi, 'getJob').mockResolvedValue({
      jobId: 'job-100',
      toolId: 'pdf-to-word',
      status: 'queued',
      currentStage: 'queued',
      originalFilename: 'Scan.pdf',
      inputSizeBytes: 50_000,
      retryCount: 0,
      createdAt: '2026-12-06T12:00:00.000Z',
      expiresAt: '2026-12-07T12:00:00.000Z',
      isExpired: false,
    });

    const cancelSpy = jest
      .spyOn(ConveraApi, 'cancelJob')
      .mockResolvedValue({ jobId: 'job-100', status: 'cancelled' });

    await renderJobScreen();
    expect(await screen.findByText('Starting...')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1700);
    });
    expect(screen.queryByText('Live')).toBeNull();
    expect(screen.queryByText('Live Sync')).toBeNull();

    // Returning from background reconciles job status + resubscribes socket
    await act(async () => {
      appStateHandler?.('active');
    });
    expect(resubscribeSpy).toHaveBeenCalledWith('job-100');

    // Cancel queued job via live panel cancel button
    await fireEvent.press(screen.getByTestId('live-conversion-cancel'));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith('job-100'));

    // Simulate failed protect-pdf job -> routes cleanly to re-enter password
    getJobSpy.mockResolvedValue({
      jobId: 'job-100',
      toolId: 'protect-pdf',
      status: 'failed',
      currentStage: 'failed',
      originalFilename: 'Secret.pdf',
      inputSizeBytes: 50_000,
      errorCode: 'CONVERSION_FAILED',
      errorMessage: 'Failed',
      retryCount: 0,
      createdAt: '2026-12-06T12:00:00.000Z',
      expiresAt: '2026-12-07T12:00:00.000Z',
      isExpired: false,
    });

    await act(async () => {
      appStateHandler?.('active');
    });

    expect(await screen.findByTestId('job-retry-button')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('job-retry-button'));
    expect(mockReplace).toHaveBeenCalledWith('/tools/protect-pdf');

    jest.useRealTimers();
  });

  it('renders LiveConversionDialog smoothly from live percentage up to 100% upon completion', async () => {
    jest.useFakeTimers();
    const onComplete = jest.fn();

    const { rerender } = await render(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="dark">
          <LiveConversionDialog
            visible
            toolName="PDF to Word"
            formatPair="PDF → DOCX"
            filename="statement.pdf"
            outputExtension=".docx"
            status="processing"
            stage="converting"
            statusMessage="Rebuilding layout & content..."
            serverProgress={52}
            isLiveConnected
            isPollingFallback={false}
            onCancel={jest.fn()}
            onCompleteAnimationEnd={onComplete}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    await act(async () => {
      jest.advanceTimersByTime(2200);
    });
    const currentPct = parseInt(
      screen.getByTestId('live-conversion-percent').props.children.join(''),
      10,
    );
    expect(currentPct).toBeGreaterThanOrEqual(52);
    expect(screen.queryByText('Queued')).toBeNull();
    expect(screen.queryByText('Saving Output')).toBeNull();
    expect(screen.queryByText('Live')).toBeNull();

    await rerender(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="dark">
          <LiveConversionDialog
            visible
            toolName="PDF to Word"
            formatPair="PDF → DOCX"
            filename="statement.pdf"
            outputExtension=".docx"
            status="completed"
            stage="completed"
            serverProgress={100}
            isLiveConnected
            isPollingFallback={false}
            onCompleteAnimationEnd={onComplete}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    await act(async () => {
      jest.advanceTimersByTime(1600);
    });

    expect(screen.getByTestId('live-conversion-percent').props.children.join('')).toBe('100%');

    await act(async () => {
      jest.advanceTimersByTime(450);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
