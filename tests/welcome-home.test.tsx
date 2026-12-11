import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DesignThemeProvider } from '@/design-system';
import { useHistoryStore } from '@/features/history/history.store';
import { useAppStore } from '@/store/app.store';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

import WelcomeScreen from '@/app/welcome';
import HomeScreen from '@/app/(tabs)/index';

function renderScreen(ui: React.ReactElement, initialMode: 'light' | 'dark' = 'light') {
  return render(
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <DesignThemeProvider initialMode={initialMode}>{ui}</DesignThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('Convera Phase 3 — Welcome & Home Screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      themeMode: 'light',
      hasCompletedOnboarding: false,
      hasHydrated: true,
    });
    useHistoryStore.setState({
      recentJobs: [],
      toolUsageCounts: {},
    });
  });

  it('renders full editorial Welcome copy, highlights, and completes onboarding without signup', async () => {
    await renderScreen(<WelcomeScreen />);

    expect(screen.getByText('Everything You Need. One Place.')).toBeTruthy();
    expect(screen.getByText('14 Tools')).toBeTruthy();
    expect(screen.getByText('No Sign-Up')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Get Started' }));
    expect(useAppStore.getState().hasCompletedOnboarding).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  });

  it('renders Home sections, genuine empty Recent Files state, and navigates to tools & categories', async () => {
    await renderScreen(<HomeScreen />);

    expect(screen.getByText('Convera')).toBeTruthy();
    expect(screen.getByText('Every File. One Place.')).toBeTruthy();
    expect(screen.getByText('Featured Tools')).toBeTruthy();
    expect(screen.getByText('Quick Access')).toBeTruthy();
    expect(screen.getByText('Categories')).toBeTruthy();
    expect(screen.getByText('No recent files yet')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('spotlight-quick-convert'));
    expect(mockPush).toHaveBeenCalledWith('/tools/pdf-to-word');

    await fireEvent.press(screen.getByTestId('featured-tool-merge-pdf'));
    expect(mockPush).toHaveBeenCalledWith('/tools/merge-pdf');

    await fireEvent.press(screen.getByRole('button', { name: 'Document Conversion, 6 tools' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(tabs)/tools',
      params: { category: 'document' },
    });
  });

  it('filters tools and recent files live via Home search and supports Clear Search on empty results', async () => {
    useHistoryStore.setState({
      recentJobs: [
        {
          jobId: 'job-1',
          toolId: 'pdf-to-word',
          toolName: 'PDF to Word',
          formatPair: 'PDF → DOCX',
          originalFilename: 'Invoice_May.pdf',
          outputFilename: 'Invoice_May.docx',
          outputExtension: '.docx',
          status: 'completed',
          createdAt: new Date().toISOString(),
        },
      ],
    });

    await renderScreen(<HomeScreen />);
    expect(screen.getByText('Invoice_May.docx')).toBeTruthy();

    const searchInput = screen.getByTestId('home-search-input');
    await fireEvent.changeText(searchInput, 'Invoice');
    expect(screen.getByText('Recent Matches (1)')).toBeTruthy();
    expect(screen.getByText('Invoice_May.docx')).toBeTruthy();

    await fireEvent.changeText(searchInput, 'zzzznothing');
    expect(screen.getByText('No matches for "zzzznothing"')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Clear Search' }));
    expect(screen.getByText('Featured Tools')).toBeTruthy();
  });
});
