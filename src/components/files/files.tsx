import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Archive,
  ArrowUpDown,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Presentation,
  Share2,
  Trash2,
  UploadCloud,
} from 'lucide-react-native';

import { useDesignTheme } from '@/design-system';
import { SecondaryButton, PrimaryButton, IconButton } from '@/components/ui/buttons';
import { Badge } from '@/components/ui/primitives';
import { DesignText } from '@/components/ui/Text';

export interface FileTypeIconProps {
  extension: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

/**
 * Monochrome icon badge conveying document category cleanly without noisy multi-color badges.
 */
export const FileTypeIcon = React.memo(function FileTypeIcon({ extension, size = 'md', style }: FileTypeIconProps) {
  const { theme } = useDesignTheme();
  const ext = extension.replace('.', '').toLowerCase();
  const boxSize = size === 'sm' ? 34 : 40;
  const iconSize = size === 'sm' ? 16 : 18;
  const color = theme.colors.textPrimary;

  const renderIcon = () => {
    if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' || ext === 'heic') {
      return <ImageIcon size={iconSize} strokeWidth={1.6} color={color} />;
    }
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      return <FileSpreadsheet size={iconSize} strokeWidth={1.6} color={color} />;
    }
    if (ext === 'pptx' || ext === 'ppt') {
      return <Presentation size={iconSize} strokeWidth={1.6} color={color} />;
    }
    if (ext === 'zip') {
      return <Archive size={iconSize} strokeWidth={1.6} color={color} />;
    }
    return <FileText size={iconSize} strokeWidth={1.6} color={color} />;
  };

  return (
    <View
      style={[
        styles.typeIconBox,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: theme.radius.sm,
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
        },
        style,
      ]}>
      {renderIcon()}
    </View>
  );
});

export interface FileMetadataProps {
  extension: string;
  sizeLabel: string;
  pageCount?: number;
  extraLabel?: string;
}

export function FileMetadata({
  extension,
  sizeLabel,
  pageCount,
  extraLabel,
}: FileMetadataProps) {
  const parts = [extension.replace('.', '').toUpperCase(), sizeLabel];
  if (typeof pageCount === 'number' && pageCount > 0) {
    parts.push(`${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`);
  }
  if (extraLabel) {
    parts.push(extraLabel);
  }

  return (
    <DesignText variant="metaMono" tone="secondary" numberOfLines={1}>
      {parts.join(' · ')}
    </DesignText>
  );
}

export interface FilePickerCardProps {
  title: string;
  subtitle: string;
  acceptedFormatsLabel: string;
  maxSizeLabel?: string;
  disabled?: boolean;
  errorText?: string;
  onPress: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function FilePickerCard({
  title,
  subtitle,
  acceptedFormatsLabel,
  maxSizeLabel,
  disabled = false,
  errorText,
  onPress,
  testID,
  style,
}: FilePickerCardProps) {
  const { theme } = useDesignTheme();

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.pickerZone,
          {
            borderRadius: theme.radius.lg,
            borderColor: errorText ? theme.colors.error : theme.colors.borderStrong,
            backgroundColor: pressed ? theme.colors.surfaceElevated : theme.colors.surfaceSecondary,
            paddingVertical: theme.spacing.xl,
            paddingHorizontal: theme.spacing.lg,
            gap: theme.spacing.sm,
            opacity: disabled ? 0.5 : 1,
          },
          style,
        ]}>
        <View
          style={[
            styles.pickerIconCircle,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.full,
            },
          ]}>
          <UploadCloud size={22} strokeWidth={1.6} color={theme.colors.textPrimary} />
        </View>
        <DesignText variant="headingMd" tone="primary" style={styles.centeredText}>
          {title}
        </DesignText>
        <DesignText variant="bodySm" tone="secondary" style={styles.centeredText}>
          {subtitle}
        </DesignText>
        <DesignText variant="caption" tone="muted" style={styles.centeredText}>
          {maxSizeLabel ? `${acceptedFormatsLabel} · Max ${maxSizeLabel}` : acceptedFormatsLabel}
        </DesignText>
      </Pressable>

      {errorText ? (
        <DesignText variant="caption" tone="error" accessibilityLiveRegion="polite">
          {errorText}
        </DesignText>
      ) : null}
    </View>
  );
}

export interface FilePreviewProps {
  filename: string;
  extension: string;
  sizeLabel: string;
  imageUri?: string;
  pageCount?: number;
  dimensionsLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function FilePreview({
  filename,
  extension,
  sizeLabel,
  imageUri,
  pageCount,
  dimensionsLabel,
  style,
}: FilePreviewProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.previewCard,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.md,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={[styles.previewThumb, { borderRadius: theme.radius.sm }]}
          resizeMode="cover"
        />
      ) : (
        <FileTypeIcon extension={extension} />
      )}
      <View style={styles.flexOne}>
        <DesignText variant="headingMd" tone="primary" numberOfLines={1}>
          {filename}
        </DesignText>
        <FileMetadata
          extension={extension}
          sizeLabel={sizeLabel}
          pageCount={pageCount}
          extraLabel={dimensionsLabel}
        />
      </View>
    </View>
  );
}

export interface SelectedFileCardProps {
  filename: string;
  extension: string;
  sizeLabel: string;
  pageCount?: number;
  thumbnailUri?: string;
  reorderable?: boolean;
  onReplace?: () => void;
  onRemove?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SelectedFileCard({
  filename,
  extension,
  sizeLabel,
  pageCount,
  thumbnailUri,
  reorderable = false,
  onReplace,
  onRemove,
  style,
}: SelectedFileCardProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.selectedCard,
        {
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.md,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      {reorderable ? (
        <ArrowUpDown size={16} strokeWidth={1.6} color={theme.colors.textMuted} />
      ) : null}
      {thumbnailUri ? (
        <Image
          source={{ uri: thumbnailUri }}
          style={[styles.smallThumb, { borderRadius: theme.radius.sm }]}
          resizeMode="cover"
        />
      ) : (
        <FileTypeIcon extension={extension} size="sm" />
      )}
      <View style={styles.flexOne}>
        <DesignText variant="bodyMd" tone="primary" numberOfLines={1} style={styles.semiBold}>
          {filename}
        </DesignText>
        <FileMetadata extension={extension} sizeLabel={sizeLabel} pageCount={pageCount} />
      </View>
      {onReplace ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Replace ${filename}`}
          onPress={onReplace}
          hitSlop={8}>
          <DesignText variant="bodySm" tone="primary" style={styles.semiBold}>
            Replace
          </DesignText>
        </Pressable>
      ) : null}
      {onRemove ? (
        <IconButton
          accessibilityLabel={`Remove ${filename}`}
          variant="ghost"
          size={36}
          onPress={onRemove}
          icon={<Trash2 size={16} strokeWidth={1.6} color={theme.colors.textSecondary} />}
        />
      ) : null}
    </View>
  );
}

export interface UploadProgressProps {
  bytesSent: number;
  bytesTotal: number;
  filename?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Displays strictly genuine upload progress computed from bytesSent / bytesTotal.
 */
export function UploadProgress({
  bytesSent,
  bytesTotal,
  filename,
  style,
}: UploadProgressProps) {
  const { theme } = useDesignTheme();
  const pct =
    bytesTotal > 0 ? Math.min(100, Math.max(0, Math.round((bytesSent / bytesTotal) * 100))) : 0;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.statusBox,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={styles.rowBetween}>
        <DesignText variant="headingMd" tone="primary" numberOfLines={1} style={styles.flexOne}>
          {filename ? `Uploading ${filename}` : 'Uploading file...'}
        </DesignText>
        <DesignText variant="metaMono" tone="primary">
          {pct}%
        </DesignText>
      </View>
      <View
        style={[
          styles.progressTrack,
          { backgroundColor: theme.colors.surfaceElevated, borderRadius: theme.radius.full },
        ]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${pct}%`,
              backgroundColor: theme.colors.accent,
              borderRadius: theme.radius.full,
            },
          ]}
        />
      </View>
    </View>
  );
}

export interface ConversionStatusProps {
  stageLabel: string;
  detailMessage?: string;
  isActive?: boolean;
  onCancel?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Displays live server stage labels without fabricated percentage estimates.
 */
export function ConversionStatus({
  stageLabel,
  detailMessage,
  isActive = true,
  onCancel,
  style,
}: ConversionStatusProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.statusBox,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={[styles.stageTitleRow, { gap: theme.spacing.sm }]}>
        <View
          style={[
            styles.stageDot,
            {
              backgroundColor: isActive ? theme.colors.accent : theme.colors.textMuted,
            },
          ]}
        />
        <DesignText variant="headingMd" tone="primary" style={styles.flexOne}>
          {stageLabel}
        </DesignText>
      </View>
      {detailMessage ? (
        <DesignText variant="bodySm" tone="secondary">
          {detailMessage}
        </DesignText>
      ) : null}
      {onCancel ? (
        <SecondaryButton label="Cancel Job" compact fullWidth={false} onPress={onCancel} />
      ) : null}
    </View>
  );
}

export interface DownloadFileCardProps {
  outputFilename: string;
  outputExtension: string;
  sizeLabel: string;
  reductionBadge?: string;
  expirationNotice?: string;
  isDownloaded?: boolean;
  isDownloading?: boolean;
  onDownload: () => void;
  onShare: () => void;
  onPreview?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const DownloadFileCard = React.memo(function DownloadFileCard({
  outputFilename,
  outputExtension,
  sizeLabel,
  reductionBadge,
  expirationNotice,
  isDownloaded = false,
  isDownloading = false,
  onDownload,
  onShare,
  onPreview,
  style,
}: DownloadFileCardProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.statusBox,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={[styles.rowStart, { gap: theme.spacing.md }]}>
        <FileTypeIcon extension={outputExtension} />
        <View style={styles.flexOne}>
          <DesignText variant="headingMd" tone="primary" numberOfLines={1}>
            {outputFilename}
          </DesignText>
          <View style={[styles.rowStartWrap, { gap: theme.spacing.sm, marginTop: 2 }]}>
            <FileMetadata extension={outputExtension} sizeLabel={sizeLabel} />
            {reductionBadge ? <Badge label={reductionBadge} tone="success" /> : null}
          </View>
        </View>
        {onPreview ? (
          <Pressable
            testID="download-card-preview"
            accessibilityRole="button"
            accessibilityLabel={`Preview ${outputFilename}`}
            accessibilityHint="Opens an in-app preview of this file"
            hitSlop={6}
            onPress={onPreview}
            style={({ pressed }) => [
              styles.previewActionIconBtn,
              {
                borderRadius: theme.radius.full,
                backgroundColor: pressed ? theme.colors.border : theme.colors.surfaceElevated,
                borderColor: theme.colors.border,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}>
            <Eye size={18} strokeWidth={1.85} color={theme.colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>

      {expirationNotice ? (
        <DesignText variant="caption" tone="secondary">
          {expirationNotice}
        </DesignText>
      ) : null}

      <View style={{ gap: theme.spacing.sm }}>
        <PrimaryButton
          label={isDownloaded ? 'Open Saved File' : 'Download & Save'}
          loading={isDownloading}
          loadingLabel="Downloading..."
          leftIcon={<Download size={18} strokeWidth={2} color={theme.colors.onAccent} />}
          onPress={onDownload}
        />
        <SecondaryButton
          label="Share File"
          leftIcon={<Share2 size={18} strokeWidth={1.75} color={theme.colors.textPrimary} />}
          onPress={onShare}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  semiBold: {
    fontWeight: '600',
  },
  centeredText: {
    textAlign: 'center',
  },
  typeIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerZone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerIconCircle: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewThumb: {
    width: 48,
    height: 48,
  },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  smallThumb: {
    width: 40,
    height: 40,
  },
  statusBox: {
    borderWidth: 0,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowStartWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  progressTrack: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stageDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  previewActionIconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
