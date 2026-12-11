import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { CONVERA_TOOLS } from '@/features/tools/registry';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const mockPush = jest.fn();
let mockParams: { category?: string } = {};

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => mockParams,
}));

import ToolsScreen from '@/app/(tabs)/tools';

async function renderToolsScreen(initialMode: 'light' | 'dark' = 'light') {
  return render(
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <DesignThemeProvider initialMode={initialMode}>
        <ToolsScreen />
      </DesignThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('Convera Phase 4 — Tools Screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('displays all 14 tools organized into the 4 canonical categories', async () => {
    await renderToolsScreen();

    expect(screen.getByText('Tools')).toBeTruthy();
    expect(screen.getByText('Document Conversion')).toBeTruthy();
    expect(screen.getByText('Image Conversion')).toBeTruthy();
    expect(screen.getByText('Spreadsheet Conversion')).toBeTruthy();
    expect(screen.getByText('PDF Management')).toBeTruthy();

    for (const tool of CONVERA_TOOLS) {
      expect(screen.getByTestId(`tool-card-${tool.id}`)).toBeTruthy();
    }
  });

  it('filters cleanly via category filter chips and respects ?category route param', async () => {
    mockParams = { category: 'pdf_management' };
    await renderToolsScreen();

    expect(screen.getByTestId('tool-card-merge-pdf')).toBeTruthy();
    expect(screen.getByTestId('tool-card-protect-pdf')).toBeTruthy();
    expect(screen.queryByTestId('tool-card-pdf-to-word')).toBeNull();

    await fireEvent.press(screen.getByTestId('tools-filter-spreadsheet'));
    expect(screen.getByTestId('tool-card-excel-to-pdf')).toBeTruthy();
    expect(screen.getByTestId('tool-card-pdf-to-excel')).toBeTruthy();
    expect(screen.queryByTestId('tool-card-merge-pdf')).toBeNull();
  });

  it('filters via live search, shows helpful empty state, and navigates cleanly to tool detail', async () => {
    await renderToolsScreen('dark');

    const input = screen.getByTestId('tools-search-input');
    await fireEvent.changeText(input, '.heic');
    expect(screen.getByTestId('tool-card-image-to-pdf')).toBeTruthy();
    expect(screen.queryByTestId('tool-card-word-to-pdf')).toBeNull();

    await fireEvent.press(screen.getByTestId('tool-card-image-to-pdf'));
    expect(mockPush).toHaveBeenCalledWith('/tools/image-to-pdf');

    await fireEvent.changeText(input, 'unknown-format-xyz');
    expect(screen.getByText('No tools match your filter')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Show All 14 Tools' }));
    expect(screen.getByTestId('tool-card-pdf-to-word')).toBeTruthy();
  });
});
