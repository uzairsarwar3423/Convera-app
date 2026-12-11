import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { ArrowDown, ArrowUp, Check, ImagePlus, Plus, RotateCcw, Trash2 } from 'lucide-react-native';

import {
  Badge,
  DesignText,
  FileMetadata,
  FilePreview,
  FileTypeIcon,
  IconButton,
  SecondaryButton,
  SectionContainer,
  SectionHeader,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import type { FilePreUploadState } from '@/features/conversion/useConversionSubmission';
import type { ToolMetadata } from '@/features/tools/registry';
import type { PickedLocalFile } from '@/utils/file-validation';
import { formatFileSize } from '@/utils/formatters';

export interface SelectedFilesSectionProps {
  tool: ToolMetadata;
  files: readonly PickedLocalFile[];
  preUploadStates?: Record<string, FilePreUploadState>;
  onPickDocuments: () => void;
  onPickImages?: () => void;
  onRemoveFile: (id: string) => void;
  onMoveFile: (index: number, direction: 'up' | 'down') => void;
  onRetryFileUpload?: (file: PickedLocalFile) => void;
}

function FileUploadStatusStrip({
  file,
  state,
  onRetry,
}: {
  file: PickedLocalFile;
  state?: FilePreUploadState;
  onRetry?: (file: PickedLocalFile) => void;
}) {
  const { theme } = useDesignTheme();
  if (!state || state.status === 'idle') return null;

  if (state.status === 'uploading') {
    const pct =
      state.totalBytes > 0
        ? Math.min(99, Math.max(1, Math.round((state.bytesSent / state.totalBytes) * 100)))
        : 15;
    return (
      <View
        testID={`file-upload-progress-${file.id}`}
        style={[
          styles.uploadStrip,
          {
            backgroundColor: theme.colors.surfaceSecondary,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm + 2,
            gap: theme.spacing.xs + 2,
          },
        ]}>
        <View style={styles.uploadStripHeader}>
          <DesignText variant="caption" tone="secondary">
            Uploading file...
          </DesignText>
          <DesignText variant="metaMono" tone="primary">
            {pct}%
          </DesignText>
        </View>
        <View
          style={[
            styles.uploadTrack,
            { backgroundColor: theme.colors.surfaceElevated, borderRadius: theme.radius.full },
          ]}>
          <View
            style={[
              styles.uploadFill,
              {
                width: `${pct}%`,
                backgroundColor: theme.colors.textPrimary,
                borderRadius: theme.radius.full,
              },
            ]}
          />
        </View>
      </View>
    );
  }

  if (state.status === 'uploaded') {
    return (
      <View
        testID={`file-upload-ready-${file.id}`}
        style={[
          styles.uploadReadyRow,
          {
            backgroundColor: theme.colors.surfaceSecondary,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs + 4,
            gap: theme.spacing.xs + 2,
          },
        ]}>
        <View
          style={[
            styles.readyCheckCircle,
            {
              backgroundColor: theme.colors.textPrimary,
              borderRadius: theme.radius.full,
            },
          ]}>
          <Check size={11} strokeWidth={2.75} color={theme.colors.canvas} />
        </View>
        <DesignText variant="caption" tone="primary" style={styles.semiBold}>
          Uploaded · Ready to convert
        </DesignText>
      </View>
    );
  }

  return (
    <View
      testID={`file-upload-error-${file.id}`}
      style={[
        styles.uploadErrorRow,
        {
          backgroundColor: theme.colors.errorSubtle,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.sm,
        },
      ]}>
      <DesignText variant="caption" tone="error" style={styles.flexOne} numberOfLines={2}>
        {state.errorMessage || 'Upload failed'}
      </DesignText>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retry uploading ${file.name}`}
          onPress={() => onRetry(file)}
          style={[
            styles.retryChip,
            {
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.full,
              paddingHorizontal: theme.spacing.sm + 2,
              paddingVertical: 5,
            },
          ]}>
          <RotateCcw size={12} strokeWidth={2} color={theme.colors.textPrimary} />
          <DesignText variant="caption" tone="primary" style={styles.semiBold}>
            Retry
          </DesignText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Displays single-file preview or reorderable multi-file stack for Merge PDF and Image to PDF.
 */
export function SelectedFilesSection({
  tool,
  files,
  preUploadStates,
  onPickDocuments,
  onPickImages,
  onRemoveFile,
  onMoveFile,
  onRetryFileUpload,
}: SelectedFilesSectionProps) {
  const { theme } = useDesignTheme();

  if (files.length === 0) {
    return null;
  }

  const isMulti = tool.maxFiles > 1;
  const canAddMore = files.length < tool.maxFiles;

  if (!isMulti && files[0]) {
    const file = files[0];
    return (
      <SectionContainer>
        <SectionHeader title="Selected File" />
        <FilePreview
          filename={file.name}
          extension={file.extension || '.bin'}
          sizeLabel={formatFileSize(file.sizeBytes)}
          imageUri={tool.category === 'image' ? file.uri : undefined}
          dimensionsLabel={
            file.width && file.height ? `${file.width}×${file.height}` : undefined
          }
        />
        <FileUploadStatusStrip
          file={file}
          state={preUploadStates?.[file.id]}
          onRetry={onRetryFileUpload}
        />
        <View style={[styles.singleActionRow, { gap: theme.spacing.sm }]}>
          <View style={styles.flexOne}>
            <SecondaryButton label="Replace File" compact onPress={onPickDocuments} />
          </View>
          <IconButton
            testID="remove-selected-file"
            accessibilityLabel={`Remove ${file.name}`}
            variant="subtle"
            size={40}
            onPress={() => onRemoveFile(file.id)}
            icon={<Trash2 size={17} strokeWidth={1.65} color={theme.colors.textSecondary} />}
          />
        </View>
      </SectionContainer>
    );
  }

  return (
    <SectionContainer>
      <View style={styles.multiHeaderRow}>
        <DesignText variant="headingMd" tone="primary">
          Selected Files ({files.length}/{tool.maxFiles})
        </DesignText>
        {files.length < tool.minFiles ? (
          <Badge
            label={`Need ${tool.minFiles - files.length} more`}
            tone="warning"
          />
        ) : (
          <Badge label="Order Ready" tone="success" />
        )}
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        {files.map((file, idx) => {
          const fileState = preUploadStates?.[file.id];
          const uploadPct =
            fileState?.status === 'uploading' && fileState.totalBytes > 0
              ? Math.min(
                  99,
                  Math.max(1, Math.round((fileState.bytesSent / fileState.totalBytes) * 100)),
                )
              : null;

          return (
            <View key={file.id} style={{ gap: 6 }}>
              <View
                style={[
                  styles.multiRowCard,
                  {
                    backgroundColor: theme.colors.surfaceSecondary,
                    borderRadius: theme.radius.md,
                    padding: theme.spacing.md,
                    gap: theme.spacing.sm,
                  },
                ]}>
                <View
                  style={[
                    styles.orderPill,
                    {
                      backgroundColor: theme.colors.surfaceElevated,
                      borderRadius: theme.radius.sm,
                    },
                  ]}>
                  <DesignText variant="metaMono" tone="primary">
                    {idx + 1}
                  </DesignText>
                </View>

                {tool.id === 'image-to-pdf' ? (
                  <Image
                    source={{ uri: file.uri }}
                    style={[styles.thumb, { borderRadius: theme.radius.sm }]}
                    resizeMode="cover"
                  />
                ) : (
                  <FileTypeIcon extension={file.extension || '.pdf'} size="sm" />
                )}

                <View style={styles.flexOne}>
                  <DesignText variant="bodyMd" tone="primary" numberOfLines={1} style={styles.semiBold}>
                    {file.name}
                  </DesignText>
                  <FileMetadata
                    extension={file.extension || '.pdf'}
                    sizeLabel={formatFileSize(file.sizeBytes)}
                    extraLabel={
                      fileState?.status === 'uploading'
                        ? `Uploading ${uploadPct ?? 0}%`
                        : fileState?.status === 'uploaded'
                          ? 'Uploaded'
                          : fileState?.status === 'error'
                            ? 'Upload failed'
                            : file.width && file.height
                              ? `${file.width}×${file.height}`
                              : undefined
                    }
                  />
                </View>

                <View style={styles.rowActions}>
                  {fileState?.status === 'error' && onRetryFileUpload ? (
                    <IconButton
                      accessibilityLabel={`Retry uploading ${file.name}`}
                      variant="ghost"
                      size={36}
                      onPress={() => onRetryFileUpload(file)}
                      icon={<RotateCcw size={15} strokeWidth={1.8} color={theme.colors.error} />}
                    />
                  ) : null}
                  <IconButton
                    testID={`move-up-${idx}`}
                    accessibilityLabel={`Move ${file.name} up`}
                    variant="ghost"
                    size={36}
                    disabled={idx === 0}
                    onPress={() => onMoveFile(idx, 'up')}
                    icon={<ArrowUp size={16} strokeWidth={1.7} color={theme.colors.textSecondary} />}
                  />
                  <IconButton
                    testID={`move-down-${idx}`}
                    accessibilityLabel={`Move ${file.name} down`}
                    variant="ghost"
                    size={36}
                    disabled={idx === files.length - 1}
                    onPress={() => onMoveFile(idx, 'down')}
                    icon={<ArrowDown size={16} strokeWidth={1.7} color={theme.colors.textSecondary} />}
                  />
                  <IconButton
                    testID={`remove-file-${idx}`}
                    accessibilityLabel={`Remove ${file.name}`}
                    variant="ghost"
                    size={36}
                    onPress={() => onRemoveFile(file.id)}
                    icon={<Trash2 size={16} strokeWidth={1.7} color={theme.colors.textSecondary} />}
                  />
                </View>
              </View>
              {fileState?.status === 'uploading' ? (
                <View
                  style={[
                    styles.uploadTrack,
                    { backgroundColor: theme.colors.surfaceElevated, borderRadius: theme.radius.full },
                  ]}>
                  <View
                    style={[
                      styles.uploadFill,
                      {
                        width: `${uploadPct ?? 12}%`,
                        backgroundColor: theme.colors.textPrimary,
                        borderRadius: theme.radius.full,
                      },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {canAddMore ? (
        <View style={[styles.singleActionRow, { gap: theme.spacing.sm }]}>
          {onPickImages ? (
            <View style={styles.flexOne}>
              <SecondaryButton
                label="Add Photos"
                compact
                leftIcon={<ImagePlus size={16} strokeWidth={1.7} color={theme.colors.textPrimary} />}
                onPress={onPickImages}
              />
            </View>
          ) : null}
          <View style={styles.flexOne}>
            <SecondaryButton
              label={onPickImages ? 'Browse Files' : 'Add More PDFs'}
              compact
              leftIcon={<Plus size={16} strokeWidth={1.7} color={theme.colors.textPrimary} />}
              onPress={onPickDocuments}
            />
          </View>
        </View>
      ) : null}
    </SectionContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  semiBold: {
    fontWeight: '600',
  },
  singleActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  multiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  multiRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderPill: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 38,
    height: 38,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadStrip: {
    justifyContent: 'center',
  },
  uploadStripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uploadTrack: {
    height: 3,
    width: '100%',
    overflow: 'hidden',
  },
  uploadFill: {
    height: 3,
  },
  uploadReadyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readyCheckCircle: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  retryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
