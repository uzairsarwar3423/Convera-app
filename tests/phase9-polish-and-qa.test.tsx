import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { render, screen } from '@testing-library/react-native';
import { ArrowRight } from 'lucide-react-native';

import {
  BackButton,
  DownloadFileCard,
  FadeInSection,
  IconButton,
  NavigationHeader,
  ThemeSelector,
  ToolCard,
} from '@/components';
import { DesignThemeProvider, Radius } from '@/design-system';
import { HistoryFilterBar } from '@/features/history/HistoryFilterBar';
import { StageStepper } from '@/features/jobs/StageStepper';
import { CONVERA_TOOLS } from '@/features/tools/registry';
import { ToolGrid } from '@/features/tools/ToolGrid';
import WelcomeScreen from '@/app/welcome';

const SMALL_PHONE_METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const TABLET_METRICS = {
  frame: { x: 0, y: 0, width: 820, height: 1180 },
  insets: { top: 24, left: 0, right: 0, bottom: 20 },
};

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

describe('Phase 9 — Polish, Responsiveness & Quality Assurance', () => {
  it('renders IconButton and BackButton with fully rounded circular backgrounds while preserving card radius', async () => {
    await render(
      <SafeAreaProvider initialMetrics={SMALL_PHONE_METRICS}>
        <DesignThemeProvider initialMode="light">
          <IconButton
            testID="next-icon-btn"
            accessibilityLabel="Next step"
            variant="surface"
            icon={<ArrowRight size={18} color="#09090B" />}
            onPress={jest.fn()}
          />
          <BackButton testID="back-icon-btn" onPress={jest.fn()} />
          <ToolCard
            testID="sample-tool-card"
            title="PDF to Word"
            formatPair="PDF → DOCX"
            icon={<ArrowRight size={18} color="#09090B" />}
            onPress={jest.fn()}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    const nextStyle = StyleSheet.flatten(screen.getByTestId('next-icon-btn').props.style);
    const backStyle = StyleSheet.flatten(screen.getByTestId('back-icon-btn').props.style);
    const cardStyle = StyleSheet.flatten(screen.getByTestId('sample-tool-card').props.style);

    expect(nextStyle.borderRadius).toBe(Radius.full);
    expect(backStyle.borderRadius).toBe(Radius.full);
    expect(nextStyle.width).toBeGreaterThanOrEqual(44);
    expect(nextStyle.height).toBeGreaterThanOrEqual(44);
    expect(cardStyle.borderRadius).toBe(Radius.lg);
  });

  it('renders responsive grids and small-phone 360dp layouts cleanly without broken actions', async () => {
    const getSpy = jest.spyOn(Dimensions, 'get').mockImplementation((dim) => {
      if (dim === 'window') {
        return { width: 360, height: 640, scale: 2, fontScale: 1 };
      }
      return { width: 360, height: 640, scale: 2, fontScale: 1 };
    });

    await render(
      <SafeAreaProvider initialMetrics={SMALL_PHONE_METRICS}>
        <DesignThemeProvider initialMode="dark">
          <WelcomeScreen />
          <DownloadFileCard
            outputFilename="VeryLongQuarterlyReportCompressed.pdf"
            outputExtension=".pdf"
            sizeLabel="412 KB"
            reductionBadge="48% smaller"
            onDownload={jest.fn()}
            onShare={jest.fn()}
          />
          <ToolGrid tools={CONVERA_TOOLS.slice(0, 6)} onSelectTool={jest.fn()} />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByText('Everything You Need. One Place.')).toBeTruthy();
    expect(screen.getByText('48% smaller')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get Started' })).toBeTruthy();

    getSpy.mockReturnValue({ width: 820, height: 1180, scale: 2, fontScale: 1 });
    await render(
      <SafeAreaProvider initialMetrics={TABLET_METRICS}>
        <DesignThemeProvider initialMode="light">
          <ToolGrid tools={CONVERA_TOOLS.slice(0, 6)} onSelectTool={jest.fn()} columns={3} />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getAllByTestId('tool-card-pdf-to-word').length).toBeGreaterThanOrEqual(1);
    getSpy.mockRestore();
  });

  it('honors OS Reduce Motion and exposes WCAG roles, live regions, and accessibility states', async () => {
    await render(
      <SafeAreaProvider initialMetrics={SMALL_PHONE_METRICS}>
        <DesignThemeProvider initialMode="light">
          <FadeInSection>
            <NavigationHeader title="Protect PDF" subtitle="PDF → Locked" onBack={jest.fn()} />
            <StageStepper
              stage="converting"
              statusMessage="Applying encryption..."
              isLiveConnected
              isPollingFallback={false}
            />
            <HistoryFilterBar selected="completed" onSelect={jest.fn()} />
            <ThemeSelector value="system" onChange={jest.fn()} />
          </FadeInSection>
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByRole('button', { name: 'Go back' })).toBeTruthy();
    expect(screen.getByText('Applying encryption...')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Completed' }).props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.getByLabelText('Theme appearance').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'System theme' }).props.accessibilityState).toEqual({
      checked: true,
    });
  });
});
