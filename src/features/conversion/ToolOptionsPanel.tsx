import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { X } from 'lucide-react-native';

import {
  Checkbox,
  DesignText,
  PasswordInput,
  SectionContainer,
  SectionHeader,
  SegmentedControl,
  SelectionRow,
  Switch,
  TextInput,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import type { ToolMetadata } from '@/features/tools/registry';
import type { ToolFormValues } from '@/features/tools/schemas';

export interface ToolOptionsPanelProps {
  tool: ToolMetadata;
  control: Control<Partial<ToolFormValues>>;
  errors: FieldErrors<Partial<ToolFormValues>>;
}

function getFieldError(errors: FieldErrors<Partial<ToolFormValues>>, key: keyof ToolFormValues): string | undefined {
  const err = errors[key];
  return typeof err?.message === 'string' ? err.message : undefined;
}

export function ToolOptionsPanel({ tool, control, errors }: ToolOptionsPanelProps) {
  const { theme } = useDesignTheme();

  if (tool.id === 'split-pdf') {
    return (
      <SectionContainer>
        <Controller
          control={control}
          name="pageRange"
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInput
              testID="split-page-range-input"
              label="Page Range"
              placeholder="e.g. 1-3, 5"
              borderless
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              rightAdornment={
                value ? (
                  <Pressable
                    testID="split-page-range-clear"
                    accessibilityRole="button"
                    accessibilityLabel="Clear page range"
                    hitSlop={8}
                    onPress={() => onChange('')}
                    style={[
                      styles.clearIconBtn,
                      {
                        backgroundColor: theme.colors.surfaceElevated,
                        borderRadius: theme.radius.full,
                      },
                    ]}>
                    <X size={13} strokeWidth={2.2} color={theme.colors.textSecondary} />
                  </Pressable>
                ) : null
              }
              errorText={getFieldError(errors, 'pageRange')}
            />
          )}
        />
      </SectionContainer>
    );
  }

  const renderToolSpecificControls = () => {
    switch (tool.id) {
      case 'protect-pdf':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="userPassword"
              render={({ field: { value, onChange, onBlur } }) => (
                <PasswordInput
                  testID="protect-password-input"
                  label="Document Password"
                  placeholder="Minimum 6 characters"
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  errorText={getFieldError(errors, 'userPassword')}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { value, onChange, onBlur } }) => (
                <PasswordInput
                  testID="protect-confirm-password-input"
                  label="Confirm Password"
                  placeholder="Re-enter password"
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  errorText={getFieldError(errors, 'confirmPassword')}
                />
              )}
            />

            <Controller
              control={control}
              name="allowPrinting"
              render={({ field: { value, onChange } }) => (
                <Checkbox
                  checked={Boolean(value)}
                  onChange={onChange}
                  label="Allow printing"
                />
              )}
            />

            <Controller
              control={control}
              name="allowCopying"
              render={({ field: { value, onChange } }) => (
                <Checkbox
                  checked={Boolean(value)}
                  onChange={onChange}
                  label="Allow copying text & images"
                />
              )}
            />
          </View>
        );

      case 'compress-pdf':
        return (
          <Controller
            control={control}
            name="preset"
            render={({ field: { value, onChange } }) => (
              <View style={{ gap: theme.spacing.sm }}>
                <SelectionRow
                  title="Low Compression — Best Clarity"
                  description="Keeps crisp images and vector artwork with subtle size savings."
                  selected={value === 'low'}
                  onPress={() => onChange('low')}
                />
                <SelectionRow
                  title="Balanced — Recommended"
                  description="Optimizes embedded images cleanly for everyday mobile sharing."
                  selected={(value ?? 'balanced') === 'balanced'}
                  onPress={() => onChange('balanced')}
                />
                <SelectionRow
                  title="Maximum — Smallest Size"
                  description="Aggressive image downsampling; ideal for large scanned PDFs."
                  selected={value === 'maximum'}
                  onPress={() => onChange('maximum')}
                />
              </View>
            )}
          />
        );

      case 'pdf-to-word':
        return (
          <Controller
            control={control}
            name="ocrMode"
            render={({ field: { value, onChange } }) => (
              <View style={{ gap: theme.spacing.xs }}>
                <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                  Text Recognition
                </DesignText>
                <SegmentedControl
                  value={value ?? 'auto'}
                  onChange={onChange}
                  options={[
                    { value: 'auto', label: 'Auto' },
                    { value: 'force', label: 'Force OCR' },
                    { value: 'off', label: 'Digital' },
                  ]}
                />
              </View>
            )}
          />
        );

      case 'pdf-to-excel':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="structure"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Sheet Organization
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'per_table'}
                    onChange={onChange}
                    options={[
                      { value: 'per_table', label: 'Per Table' },
                      { value: 'single_sheet', label: 'Single Sheet' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="ocrMode"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Scanned Table OCR
                  </DesignText>
                  <SegmentedControl
                    value={(value as 'auto' | 'force') ?? 'auto'}
                    onChange={onChange}
                    options={[
                      { value: 'auto', label: 'Auto Detect' },
                      { value: 'force', label: 'Force OCR' },
                    ]}
                  />
                </View>
              )}
            />
          </View>
        );

      case 'pdf-to-image':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="format"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Image Format
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'png'}
                    onChange={onChange}
                    options={[
                      { value: 'png', label: 'PNG (Sharp)' },
                      { value: 'jpg', label: 'JPG (Compact)' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="dpi"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Resolution
                  </DesignText>
                  <SegmentedControl
                    value={String(value ?? 150) as '150' | '300'}
                    onChange={(next) => onChange(Number(next) as 150 | 300)}
                    options={[
                      { value: '150', label: 'Standard 150 DPI' },
                      { value: '300', label: 'High 300 DPI' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="pageRange"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  label="Page Range (Optional)"
                  placeholder="All pages (or e.g. 1-5)"
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  errorText={getFieldError(errors, 'pageRange')}
                />
              )}
            />
          </View>
        );

      case 'image-to-pdf':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="pageSize"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Page Size
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'fit'}
                    onChange={onChange}
                    options={[
                      { value: 'fit', label: 'Fit Image' },
                      { value: 'a4', label: 'A4' },
                      { value: 'letter', label: 'Letter' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="orientation"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Orientation
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'auto'}
                    onChange={onChange}
                    options={[
                      { value: 'auto', label: 'Auto' },
                      { value: 'portrait', label: 'Portrait' },
                      { value: 'landscape', label: 'Landscape' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="margin"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Margins
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'none'}
                    onChange={onChange}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'small', label: 'Small' },
                      { value: 'medium', label: 'Medium' },
                    ]}
                  />
                </View>
              )}
            />
          </View>
        );

      case 'pdf-to-ppt':
        return (
          <Controller
            control={control}
            name="mode"
            render={({ field: { value, onChange } }) => (
              <View style={{ gap: theme.spacing.xs }}>
                <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                  Slide Mode
                </DesignText>
                <SegmentedControl
                  value={(value as 'editable' | 'images') ?? 'editable'}
                  onChange={onChange}
                  options={[
                    { value: 'editable', label: 'Editable Text' },
                    { value: 'images', label: 'Slide Images' },
                  ]}
                />
              </View>
            )}
          />
        );

      case 'ppt-to-pdf':
        return (
          <Controller
            control={control}
            name="includeNotes"
            render={({ field: { value, onChange } }) => (
              <Switch
                value={Boolean(value)}
                onValueChange={onChange}
                label="Include Speaker Notes"
              />
            )}
          />
        );

      case 'word-to-ppt':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="splitBy"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Slide Splitting
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'headings'}
                    onChange={onChange}
                    options={[
                      { value: 'headings', label: 'Headings' },
                      { value: 'sections', label: 'Sections' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="theme"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Presentation Style
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'light'}
                    onChange={onChange}
                    options={[
                      { value: 'light', label: 'Light Canvas' },
                      { value: 'dark', label: 'Dark Canvas' },
                    ]}
                  />
                </View>
              )}
            />
          </View>
        );

      case 'ppt-to-word':
        return (
          <View style={{ gap: theme.spacing.sm }}>
            <Controller
              control={control}
              name="includeNotes"
              render={({ field: { value, onChange } }) => (
                <Switch
                  value={Boolean(value)}
                  onValueChange={onChange}
                  label="Include Speaker Notes"
                />
              )}
            />
            <Controller
              control={control}
              name="includeThumbnails"
              render={({ field: { value, onChange } }) => (
                <Switch
                  value={Boolean(value)}
                  onValueChange={onChange}
                  label="Include Slide Previews"
                />
              )}
            />
          </View>
        );

      case 'excel-to-pdf':
        return (
          <View style={{ gap: theme.spacing.md }}>
            <Controller
              control={control}
              name="orientation"
              render={({ field: { value, onChange } }) => (
                <View style={{ gap: theme.spacing.xs }}>
                  <DesignText variant="bodySm" tone="primary" style={styles.optionLabel}>
                    Page Orientation
                  </DesignText>
                  <SegmentedControl
                    value={value ?? 'auto'}
                    onChange={onChange}
                    options={[
                      { value: 'auto', label: 'Auto' },
                      { value: 'portrait', label: 'Portrait' },
                      { value: 'landscape', label: 'Landscape' },
                    ]}
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="fitToPage"
              render={({ field: { value, onChange } }) => (
                <Switch
                  value={Boolean(value)}
                  onValueChange={onChange}
                  label="Fit Columns to Page Width"
                />
              )}
            />
            <Controller
              control={control}
              name="showGridlines"
              render={({ field: { value, onChange } }) => (
                <Switch
                  value={Boolean(value)}
                  onValueChange={onChange}
                  label="Show Cell Gridlines"
                />
              )}
            />
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SectionContainer>
      <SectionHeader title="Options" />
      <View style={{ gap: theme.spacing.md }}>
        {renderToolSpecificControls()}

        <Controller
          control={control}
          name="outputFilename"
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInput
              label="Output Filename"
              placeholder={`Optional (${tool.outputExtension})`}
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              errorText={getFieldError(errors, 'outputFilename')}
            />
          )}
        />
      </View>
    </SectionContainer>
  );
}

const styles = StyleSheet.create({
  optionLabel: {
    fontWeight: '500',
  },
  clearIconBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
