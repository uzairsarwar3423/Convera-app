import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { getToolById } from '@/features/tools/registry';
import { ConversionWorkflowScreen } from '@/features/conversion/ConversionWorkflowScreen';
import * as Picker from '@/features/conversion/file-picker';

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
  useLocalSearchParams: () => ({}),
}));

function renderWorkflow(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <DesignThemeProvider initialMode="light">{ui}</DesignThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('Phase 5 ConversionWorkflowScreen Specialized Flows', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('supports Merge PDF multi-selection, reordering, removal, and submission order', async () => {
    const mergeTool = getToolById('merge-pdf')!;
    const onSubmit = jest.fn();

    jest.spyOn(Picker, 'pickDocumentsForTool').mockResolvedValueOnce({
      canceled: false,
      files: [
        {
          id: 'p1',
          uri: 'file:///first.pdf',
          name: 'first.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
        },
        {
          id: 'p2',
          uri: 'file:///second.pdf',
          name: 'second.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 4096,
        },
      ],
    });

    await renderWorkflow(
      <ConversionWorkflowScreen tool={mergeTool} onBack={jest.fn()} onSubmitConversion={onSubmit} />,
    );

    const submitBtn = screen.getByTestId('tool-primary-submit');
    expect(submitBtn.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    expect(await screen.findByText('Selected Files (2/20)')).toBeTruthy();

    // Move first.pdf down -> second.pdf becomes item #1
    await fireEvent.press(screen.getByTestId('move-down-0'));
    await fireEvent.press(screen.getByTestId('tool-primary-submit'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0].map((f: { name: string }) => f.name)).toEqual([
      'second.pdf',
      'first.pdf',
    ]);

    // Removing one leaves < 2 files -> disables submit
    await fireEvent.press(screen.getByTestId('remove-file-0'));
    expect(screen.getByTestId('tool-primary-submit').props.accessibilityState?.disabled).toBe(true);
  });

  it('handles canceled picker cleanly and shows validation error for unsupported extension', async () => {
    const splitTool = getToolById('split-pdf')!;
    jest
      .spyOn(Picker, 'pickDocumentsForTool')
      .mockResolvedValueOnce({ canceled: true, files: [] })
      .mockResolvedValueOnce({
        canceled: false,
        files: [
          {
            id: 'bad',
            uri: 'file:///notes.txt',
            name: 'notes.txt',
            extension: '.txt',
            mimeType: 'text/plain',
            sizeBytes: 512,
          },
        ],
      });

    await renderWorkflow(<ConversionWorkflowScreen tool={splitTool} onBack={jest.fn()} />);

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    expect(screen.queryByText('File validation issue')).toBeNull();

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    expect(await screen.findByText('File validation issue')).toBeTruthy();
  });

  it('validates Protect PDF matching passwords and Compress PDF preset selection', async () => {
    const protectTool = getToolById('protect-pdf')!;
    const onProtectSubmit = jest.fn();

    jest.spyOn(Picker, 'pickDocumentsForTool').mockResolvedValueOnce({
      canceled: false,
      files: [
        {
          id: 'doc',
          uri: 'file:///doc.pdf',
          name: 'doc.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
        },
      ],
    });

    await renderWorkflow(
      <ConversionWorkflowScreen
        tool={protectTool}
        onBack={jest.fn()}
        onSubmitConversion={onProtectSubmit}
      />,
    );

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    await screen.findByText('Selected File');

    await fireEvent.changeText(screen.getByTestId('protect-password-input'), 'Secret#1');
    await fireEvent.changeText(screen.getByTestId('protect-confirm-password-input'), 'Wrong#1');
    await fireEvent.press(screen.getByTestId('tool-primary-submit'));
    expect(await screen.findByText('Passwords do not match.')).toBeTruthy();
    expect(onProtectSubmit).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('protect-confirm-password-input'), 'Secret#1');
    await fireEvent.press(screen.getByTestId('tool-primary-submit'));

    await waitFor(() => expect(onProtectSubmit).toHaveBeenCalledTimes(1));
    expect(onProtectSubmit.mock.calls[0]?.[1]).toEqual({
      userPassword: 'Secret#1',
      allowPrinting: true,
      allowCopying: false,
    });
  });

  it('submits Compress PDF preset cleanly', async () => {
    const compressTool = getToolById('compress-pdf')!;
    const onCompressSubmit = jest.fn();

    jest.spyOn(Picker, 'pickDocumentsForTool').mockResolvedValueOnce({
      canceled: false,
      files: [
        {
          id: 'scan',
          uri: 'file:///scan.pdf',
          name: 'scan.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 5120,
        },
      ],
    });

    await renderWorkflow(
      <ConversionWorkflowScreen
        tool={compressTool}
        onBack={jest.fn()}
        onSubmitConversion={onCompressSubmit}
      />,
    );

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    await screen.findByText('Selected File');

    await fireEvent.press(screen.getByRole('radio', { name: /Maximum — Smallest Size/i }));
    await fireEvent.press(screen.getByTestId('tool-primary-submit'));

    await waitFor(() => expect(onCompressSubmit).toHaveBeenCalledTimes(1));
    expect(onCompressSubmit.mock.calls[0]?.[1]).toEqual({ preset: 'maximum' });
  });

  it('triggers instant auto-upload callback on file selection and reflects inline upload status', async () => {
    const pdfTool = getToolById('pdf-to-word')!;
    const onFilesPicked = jest.fn();

    jest.spyOn(Picker, 'pickDocumentsForTool').mockResolvedValueOnce({
      canceled: false,
      files: [
        {
          id: 'doc-ready',
          uri: 'file:///statement.pdf',
          name: 'statement.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
        },
      ],
    });

    const { rerender } = await renderWorkflow(
      <ConversionWorkflowScreen
        tool={pdfTool}
        onBack={jest.fn()}
        onFilesPicked={onFilesPicked}
        preUploadStates={{}}
      />,
    );

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    expect(await screen.findByText('statement.pdf')).toBeTruthy();
    expect(onFilesPicked).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 'doc-ready', name: 'statement.pdf' })],
      true,
    );

    await rerender(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="light">
          <ConversionWorkflowScreen
            tool={pdfTool}
            onBack={jest.fn()}
            onFilesPicked={onFilesPicked}
            preUploadStates={{
              'doc-ready': {
                status: 'uploading',
                bytesSent: 1024,
                totalBytes: 2048,
              },
            }}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('file-upload-progress-doc-ready')).toBeTruthy();
    expect(screen.getByTestId('tool-primary-submit').props.accessibilityState?.disabled).toBe(true);

    await rerender(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="light">
          <ConversionWorkflowScreen
            tool={pdfTool}
            onBack={jest.fn()}
            onFilesPicked={onFilesPicked}
            preUploadStates={{
              'doc-ready': {
                status: 'uploaded',
                bytesSent: 2048,
                totalBytes: 2048,
                uploadedFileId: 'srv-1',
              },
            }}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('file-upload-ready-doc-ready')).toBeTruthy();
    expect(screen.getByText('Uploaded · Ready to convert')).toBeTruthy();
    expect(screen.getByTestId('tool-primary-submit').props.accessibilityState?.disabled).toBe(false);
  });

  it('renders Split PDF with a single minimalist range input and no extra mode or filename clutter', async () => {
    const splitTool = getToolById('split-pdf')!;
    const onSplitSubmit = jest.fn();

    jest.spyOn(Picker, 'pickDocumentsForTool').mockResolvedValueOnce({
      canceled: false,
      files: [
        {
          id: 'split-src',
          uri: 'file:///report.pdf',
          name: 'report.pdf',
          extension: '.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 4096,
        },
      ],
    });

    await renderWorkflow(
      <ConversionWorkflowScreen
        tool={splitTool}
        onBack={jest.fn()}
        onSubmitConversion={onSplitSubmit}
      />,
    );

    expect(screen.getByTestId('split-page-range-input')).toBeTruthy();
    expect(screen.queryByText('Split Mode')).toBeNull();
    expect(screen.queryByText('Output Filename')).toBeNull();
    expect(screen.queryByText('Options')).toBeNull();

    await fireEvent.press(screen.getByTestId('tool-file-dropzone'));
    await screen.findByText('report.pdf');

    await fireEvent.press(screen.getByTestId('tool-primary-submit'));
    expect(
      await screen.findByText('Enter at least one page number or range (e.g. 1-3, 5).'),
    ).toBeTruthy();
    expect(onSplitSubmit).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('split-page-range-input'), ' 1 \u2013 3 , 5 ');
    expect(screen.getByTestId('split-page-range-clear')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('tool-primary-submit'));
    await waitFor(() => expect(onSplitSubmit).toHaveBeenCalledTimes(1));
    expect(onSplitSubmit.mock.calls[0]?.[1]).toEqual({
      mode: 'range',
      pageRange: '1-3, 5',
    });
  });
});
