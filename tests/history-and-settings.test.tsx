import React from 'react';
import { Platform, Share } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { useHistoryStore, type RecentJobRecord } from '@/features/history/history.store';
import {
  filterHistoryJobs,
  getExpiredJobIds,
  mergeServerAndLocalJobs,
} from '@/features/history/history.utils';
import {
  calculateLocalCacheSummary,
  purgeLocalCache,
} from '@/features/settings/cache-manager';
import { ConveraApi } from '@/services/api/convera-api';
import * as FileTransfer from '@/services/files/file-transfer';
import * as DeviceIdentity from '@/services/storage/device-identity';
import type { JobDetailDto } from '@/types/api';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

import HistoryTabScreen from '@/app/(tabs)/history';
import SettingsTabScreen from '@/app/(tabs)/settings';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });

  return render(
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <QueryClientProvider client={qc}>
        <DesignThemeProvider initialMode="light">{ui}</DesignThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const FIXED_NOW = Date.parse('2026-12-06T12:00:00.000Z');

describe('Phase 8 — History & Settings', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockPush.mockReset();
    useHistoryStore.setState({ recentJobs: [], toolUsageCounts: {} });
  });

  it('merges server jobs with local cached URIs, detects expiry, and filters accurately', () => {
    const localJobs: RecentJobRecord[] = [
      {
        jobId: 'job-1',
        toolId: 'pdf-to-word',
        toolName: 'PDF to Word',
        formatPair: 'PDF → DOCX',
        originalFilename: 'Contract.pdf',
        outputFilename: 'Contract.docx',
        outputExtension: '.docx',
        outputSizeBytes: 24_000,
        localFileUri: 'file:///docs/convera/outputs/job-1/Contract.docx',
        status: 'completed',
        createdAt: '2026-12-06T11:30:00.000Z',
        expiresAt: '2026-12-07T11:30:00.000Z',
      },
      {
        jobId: 'job-local-only',
        toolId: 'split-pdf',
        toolName: 'Split PDF',
        formatPair: 'PDF → ZIP',
        originalFilename: 'Slides.pdf',
        status: 'completed',
        createdAt: '2026-12-05T10:00:00.000Z',
        expiresAt: '2026-12-06T10:00:00.000Z',
      },
    ];

    const serverJobs: JobDetailDto[] = [
      {
        jobId: 'job-1',
        toolId: 'pdf-to-word',
        status: 'completed',
        currentStage: 'completed',
        originalFilename: 'Contract.pdf',
        inputSizeBytes: 50_000,
        outputFilename: 'Contract.docx',
        outputSizeBytes: 24_576,
        retryCount: 0,
        createdAt: '2026-12-06T11:30:00.000Z',
        expiresAt: '2026-12-07T11:30:00.000Z',
        isExpired: false,
      },
      {
        jobId: 'job-failed',
        toolId: 'compress-pdf',
        status: 'failed',
        currentStage: 'failed',
        originalFilename: 'Broken.pdf',
        inputSizeBytes: 12_000,
        errorCode: 'CORRUPT_INPUT',
        errorMessage: 'Corrupt PDF',
        retryCount: 0,
        createdAt: '2026-12-06T11:45:00.000Z',
        expiresAt: '2026-12-07T11:45:00.000Z',
        isExpired: false,
      },
    ];

    const merged = mergeServerAndLocalJobs(serverJobs, localJobs, FIXED_NOW);
    expect(merged).toHaveLength(3);
    expect(merged[0].jobId).toBe('job-failed');
    expect(merged[1].localFileUri).toBe('file:///docs/convera/outputs/job-1/Contract.docx');
    expect(merged[2].status).toBe('expired');

    expect(getExpiredJobIds(merged, FIXED_NOW)).toEqual(['job-local-only']);

    expect(
      filterHistoryJobs(merged, { statusFilter: 'completed', searchQuery: '', nowMs: FIXED_NOW }).map(
        (j) => j.jobId,
      ),
    ).toEqual(['job-1']);

    expect(
      filterHistoryJobs(merged, { statusFilter: 'failed', searchQuery: 'broken', nowMs: FIXED_NOW }).map(
        (j) => j.jobId,
      ),
    ).toEqual(['job-failed']);

    expect(
      filterHistoryJobs(merged, { statusFilter: 'expired', searchQuery: '', nowMs: FIXED_NOW }).map(
        (j) => j.jobId,
      ),
    ).toEqual(['job-local-only']);
  });

  it('calculates cache size and purges local files while preserving history entries', () => {
    useHistoryStore.setState({
      recentJobs: [
        {
          jobId: 'job-cached',
          toolId: 'pdf-to-word',
          toolName: 'PDF to Word',
          formatPair: 'PDF → DOCX',
          originalFilename: 'Invoice.pdf',
          localFileUri: 'file:///docs/convera/outputs/job-cached/Invoice.docx',
          status: 'completed',
          createdAt: '2026-12-06T11:00:00.000Z',
        },
      ],
    });

    const sizeSpy = jest
      .spyOn(FileTransfer, 'getLocalCacheSizeBytes')
      .mockReturnValueOnce(2_097_152)
      .mockReturnValueOnce(0);
    const purgeSpy = jest.spyOn(FileTransfer, 'purgeLocalOutputsCache').mockImplementation(() => {});

    const before = calculateLocalCacheSummary();
    expect(before.bytes).toBe(2_097_152);
    expect(before.formattedSize).toBe('2.00 MB');
    expect(before.cachedFileCount).toBe(1);

    const after = purgeLocalCache();
    expect(purgeSpy).toHaveBeenCalledTimes(1);
    expect(sizeSpy).toHaveBeenCalledTimes(2);
    expect(after.bytes).toBe(0);
    expect(after.cachedFileCount).toBe(0);
    expect(useHistoryStore.getState().recentJobs).toHaveLength(1);
    expect(useHistoryStore.getState().recentJobs[0].localFileUri).toBeUndefined();
  });

  it('renders paginated History screen, filters statuses, runs Download/Retry/Delete/Clear Expired actions', async () => {
    let serverRows: JobDetailDto[] = [
      {
        jobId: 'job-done',
        toolId: 'pdf-to-word',
        status: 'completed',
        currentStage: 'completed',
        originalFilename: 'Report.pdf',
        inputSizeBytes: 100_000,
        outputFilename: 'Report.docx',
        outputSizeBytes: 51_200,
        retryCount: 0,
        createdAt: '2026-12-06T11:50:00.000Z',
        expiresAt: '2099-12-07T11:50:00.000Z',
        isExpired: false,
      },
      {
        jobId: 'job-err',
        toolId: 'compress-pdf',
        status: 'failed',
        currentStage: 'failed',
        originalFilename: 'Scan.pdf',
        inputSizeBytes: 90_000,
        retryCount: 0,
        createdAt: '2026-12-06T11:40:00.000Z',
        expiresAt: '2099-12-07T11:40:00.000Z',
        isExpired: false,
      },
      {
        jobId: 'job-old',
        toolId: 'word-to-pdf',
        status: 'expired',
        currentStage: 'completed',
        originalFilename: 'Old.docx',
        inputSizeBytes: 40_000,
        retryCount: 0,
        createdAt: '2026-12-01T10:00:00.000Z',
        expiresAt: '2026-12-02T10:00:00.000Z',
        isExpired: true,
      },
    ];

    const page2Rows: JobDetailDto[] = [
      {
        jobId: 'job-page2',
        toolId: 'split-pdf',
        status: 'completed',
        currentStage: 'completed',
        originalFilename: 'Manual.pdf',
        inputSizeBytes: 80_000,
        outputFilename: 'Manual_split.zip',
        outputSizeBytes: 60_000,
        retryCount: 0,
        createdAt: '2026-11-30T10:00:00.000Z',
        expiresAt: '2099-12-07T10:00:00.000Z',
        isExpired: false,
      },
    ];

    const listJobsSpy = jest.spyOn(ConveraApi, 'listJobs').mockImplementation(async (params) => {
      if (params?.cursor === 'cursor-page-2') {
        serverRows = [...serverRows, ...page2Rows];
        return { items: page2Rows, nextCursor: null };
      }
      const items = params?.status
        ? serverRows.filter((item) => item.status === params.status)
        : serverRows;
      return {
        items,
        nextCursor: serverRows.some((r) => r.jobId === 'job-page2') ? null : 'cursor-page-2',
      };
    });

    jest.spyOn(ConveraApi, 'getDownloadInfo').mockResolvedValue({
      downloadUrl: 'https://example.com/report.docx',
      outputFilename: 'Report.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      sizeBytes: 51_200,
      expiresAt: '2099-12-07T11:50:00.000Z',
    });
    const downloadSpy = jest
      .spyOn(FileTransfer, 'downloadOutputFile')
      .mockResolvedValue('file:///docs/convera/outputs/job-done/Report.docx');
    const retrySpy = jest.spyOn(ConveraApi, 'retryJob').mockImplementation(async (jobId) => {
      serverRows = serverRows.map((row) =>
        row.jobId === jobId ? { ...row, status: 'queued', currentStage: 'queued' } : row,
      );
      return {
        jobId,
        toolId: 'compress-pdf',
        status: 'queued',
        currentStage: 'queued',
        queuedAt: '2026-12-06T11:55:00.000Z',
      };
    });
    const deleteSpy = jest.spyOn(ConveraApi, 'deleteJob').mockImplementation(async (jobId) => {
      serverRows = serverRows.filter((row) => row.jobId !== jobId);
      return { jobId, deleted: true };
    });

    await renderWithProviders(<HistoryTabScreen />);

    expect(await screen.findByText('Report.docx')).toBeTruthy();
    expect(screen.getByText('Scan.pdf')).toBeTruthy();
    expect(screen.getByText('Old.docx')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('history-load-more-button'));
    expect(await screen.findByText('Manual_split.zip')).toBeTruthy();
    expect(listJobsSpy).toHaveBeenCalledTimes(2);

    await fireEvent.press(screen.getByTestId('history-filter-expired'));
    expect(await screen.findByText('Old.docx')).toBeTruthy();
    expect(screen.queryByText('Report.docx')).toBeNull();
    await fireEvent.press(screen.getByTestId('history-filter-all'));
    expect(await screen.findByText('Report.docx')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('history-download-job-done'));
    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText('Saved to device')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('history-retry-job-err'));
    await waitFor(() => {
      expect(retrySpy).toHaveBeenCalledWith('job-err');
    });

    await fireEvent.press(screen.getByTestId('history-clear-expired-button'));
    expect(screen.getByText('Clear expired jobs?')).toBeTruthy();
    const confirmButtons = screen.getAllByRole('button', { name: 'Clear Expired' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('job-old');
    });
    expect(await screen.findByText('Cleared 1 expired job')).toBeTruthy();
  }, 20000);

  it('displays cache size, clears cache via confirmation, copies/shares Device ID, and opens About', async () => {
    useHistoryStore.setState({
      recentJobs: [
        {
          jobId: 'job-cache-1',
          toolId: 'pdf-to-word',
          toolName: 'PDF to Word',
          formatPair: 'PDF → DOCX',
          originalFilename: 'Draft.pdf',
          localFileUri: 'file:///docs/convera/outputs/job-cache-1/Draft.docx',
          status: 'completed',
          createdAt: '2026-12-06T11:00:00.000Z',
        },
      ],
    });

    jest.spyOn(FileTransfer, 'getLocalCacheSizeBytes').mockReturnValue(1_048_576);
    const purgeSpy = jest.spyOn(FileTransfer, 'purgeLocalOutputsCache').mockImplementation(() => {});
    jest
      .spyOn(DeviceIdentity, 'getDeviceIdPreview')
      .mockResolvedValue('12345678-90ab-cdef-1234-567890abcdef');

    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const shareSpy = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });

    await renderWithProviders(<SettingsTabScreen />);

    expect(await screen.findByText('1.00 MB')).toBeTruthy();
    expect(await screen.findByText('12345678...cdef')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('settings-device-id-row'));
    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledWith({
        message: '12345678-90ab-cdef-1234-567890abcdef',
        title: 'Convera Device ID',
      });
    });

    await fireEvent.press(screen.getByTestId('settings-clear-cache-row'));
    expect(screen.getByText('Clear local cache?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear Cache' }));

    expect(purgeSpy).toHaveBeenCalledTimes(1);
    expect(useHistoryStore.getState().recentJobs[0].localFileUri).toBeUndefined();

    await fireEvent.press(screen.getByRole('button', { name: 'About Convera' }));
    expect(mockPush).toHaveBeenCalledWith('/settings/about');

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await act(async () => undefined);
  });
});
