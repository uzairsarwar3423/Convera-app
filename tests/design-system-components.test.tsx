import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FileText, Home, Layers } from 'lucide-react-native';

import { DesignThemeProvider, useDesignTheme } from '@/design-system';
import {
  BottomTabBar,
  Checkbox,
  ConversionStatus,
  DownloadFileCard,
  EmptyState,
  ErrorState,
  FeaturedToolCard,
  FilePickerCard,
  PasswordInput,
  PrimaryButton,
  SearchInput,
  SecondaryButton,
  SegmentedControl,
  SelectedFileCard,
  Slider,
  SuccessState,
  Switch,
  ThemeSelector,
  ToolCard,
  UploadProgress,
} from '@/components';

const TEST_SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

async function renderWithTheme(ui: React.ReactElement, initialMode: 'light' | 'dark' = 'light') {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA_METRICS}>
      <DesignThemeProvider initialMode={initialMode}>{ui}</DesignThemeProvider>
    </SafeAreaProvider>,
  );
}

function ThemeProbe() {
  const { resolvedScheme, theme } = useDesignTheme();
  return <EmptyState title={resolvedScheme} description={theme.colors.canvas} />;
}

describe('Convera Design System Components', () => {
  it('switches themes cleanly via ThemeSelector', async () => {
    await renderWithTheme(
      <>
        <ThemeSelector />
        <ThemeProbe />
      </>,
      'light',
    );

    expect(screen.getByText('light')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Dark theme'));
    expect(screen.getByText('dark')).toBeTruthy();
    expect(screen.getByText('#09090B')).toBeTruthy();
  });

  it('handles PrimaryButton, SecondaryButton, disabled, and loading states', async () => {
    const onPress = jest.fn();
    const { rerender } = await renderWithTheme(
      <>
        <PrimaryButton label="Convert Now" onPress={onPress} />
        <SecondaryButton label="Cancel" disabled onPress={onPress} />
      </>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Convert Now' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <DesignThemeProvider initialMode="light">
        <PrimaryButton label="Convert Now" loading loadingLabel="Starting..." onPress={onPress} />
      </DesignThemeProvider>,
    );
    expect(screen.getByText('Starting...')).toBeTruthy();
  });

  it('supports PasswordInput toggle, SearchInput clear, SegmentedControl, Checkbox, Switch, and Slider', async () => {
    const onSearch = jest.fn();
    const onSegment = jest.fn();
    const onCheck = jest.fn();
    const onSwitch = jest.fn();
    const onSlide = jest.fn();

    await renderWithTheme(
      <>
        <PasswordInput label="PDF Password" value="Secret#99" onChangeText={() => undefined} />
        <SearchInput value="merge" onChangeText={onSearch} />
        <SegmentedControl
          value="balanced"
          onChange={onSegment}
          options={[
            { value: 'low', label: 'Low' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'maximum', label: 'Max' },
          ]}
        />
        <Checkbox checked={false} onChange={onCheck} label="Allow printing" />
        <Switch value={false} onValueChange={onSwitch} label="High DPI" />
        <Slider label="Quality" value={50} min={0} max={100} step={10} onChange={onSlide} />
      </>,
    );

    await fireEvent.press(screen.getByLabelText('Show password'));
    expect(screen.getByLabelText('Hide password')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Clear search'));
    expect(onSearch).toHaveBeenCalledWith('');

    await fireEvent.press(screen.getByRole('radio', { name: 'Max' }));
    expect(onSegment).toHaveBeenCalledWith('maximum');

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Allow printing' }));
    expect(onCheck).toHaveBeenCalledWith(true);

    await fireEvent.press(screen.getByRole('switch', { name: 'High DPI' }));
    expect(onSwitch).toHaveBeenCalledWith(true);

    await fireEvent.press(screen.getByLabelText('Increase Quality'));
    expect(onSlide).toHaveBeenCalledWith(60);
  });

  it('renders ToolCard, FeaturedToolCard, BottomTabBar, and File/Feedback primitives', async () => {
    const onTab = jest.fn();
    const onTool = jest.fn();
    const onDownload = jest.fn();
    const onShare = jest.fn();

    await renderWithTheme(
      <>
        <ToolCard
          title="PDF to Word"
          formatPair="PDF → DOCX"
          icon={<FileText size={20} color="#09090B" />}
          onPress={onTool}
        />
        <FeaturedToolCard
          title="Merge PDF"
          subtitle="Combine ordered documents"
          formatPair="PDF → PDF"
          icon={<Layers size={20} color="#09090B" />}
          onPress={onTool}
        />
        <FilePickerCard
          title="Select PDF"
          subtitle="Choose a document from your device"
          acceptedFormatsLabel="PDF only"
          maxSizeLabel="10 MB"
          onPress={onTool}
        />
        <SelectedFileCard
          filename="Contract.pdf"
          extension=".pdf"
          sizeLabel="1.4 MB"
          pageCount={8}
        />
        <UploadProgress bytesSent={25} bytesTotal={100} filename="Contract.pdf" />
        <ConversionStatus stageLabel="Converting to DOCX..." />
        <DownloadFileCard
          outputFilename="Contract.docx"
          outputExtension=".docx"
          sizeLabel="820 KB"
          onDownload={onDownload}
          onShare={onShare}
        />
        <SuccessState title="Ready" description="Converted cleanly" />
        <ErrorState message="Unsupported encrypted PDF" />
        <BottomTabBar
          items={[
            {
              key: 'home',
              label: 'Home',
              focused: true,
              icon: (color) => <Home size={20} color={color} />,
              onPress: onTab,
            },
          ]}
        />
      </>,
    );

    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('Converting to DOCX...')).toBeTruthy();
    expect(screen.getByText('Contract.docx')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Download & Save' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(onTab).toHaveBeenCalledTimes(1);
  });
});
