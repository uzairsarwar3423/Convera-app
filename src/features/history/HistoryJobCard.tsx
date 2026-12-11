import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Download, Eye, RotateCcw, Share2, Trash2 } from 'lucide-react-native';

import { Badge, DesignText, FileTypeIcon } from '@/components';
import { useDesignTheme } from '@/design-system';
import type { ConversionJobStatus, RecentJobRecord } from '@/features/history/history.store';
import { formatFileSize, formatRelativeTimestamp, getJobStatusPresentation } from '@/utils/formatters';

export interface HistoryJobCardProps {
  job: RecentJobRecord;
  effectiveStatus: ConversionJobStatus;
  busy?: boolean;
  onPress: () => void;
  onPreview?: () => void;
  onDownload: () => void;
  onShare: () => void;
  onRetry: () => void;
  onDelete: () => void;
}

interface CompactActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  testID?: string;
}

function CompactActionButton({
  label,
  icon,
  onPress,
  disabled = false,
  tone = 'default',
  testID,
}: CompactActionButtonProps) {
  const { theme } = useDesignTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          backgroundColor: pressed ? theme.colors.border : theme.colors.surfaceElevated,
          borderRadius: theme.radius.sm,
          paddingHorizontal: theme.spacing.sm + 2,
          opacity: disabled ? 0.5 : 1,
        },
      ]}>
      {icon}
      <DesignText
        variant="caption"
        tone={tone === 'danger' ? 'error' : 'primary'}
        style={styles.actionLabel}>
        {label}
      </DesignText>
    </Pressable>
  );
}

/**
 * Borderless conversion history card with status badge and non-nested row actions.
 */
export const HistoryJobCard = React.memo(function HistoryJobCard({
  job,
  effectiveStatus,
  busy = false,
  onPress,
  onPreview,
  onDownload,
  onShare,
  onRetry,
  onDelete,
}: HistoryJobCardProps) {
  const { theme } = useDesignTheme();
  const statusInfo = getJobStatusPresentation(effectiveStatus);

  const displayName = job.outputFilename ?? job.originalFilename;
  const ext = job.outputExtension ?? displayName.split('.').pop() ?? 'pdf';
  const sizeLabel =
    typeof job.outputSizeBytes === 'number' ? formatFileSize(job.outputSizeBytes) : null;
  const timeLabel = formatRelativeTimestamp(job.createdAt);
  const metaParts = [job.formatPair || job.toolName, timeLabel, sizeLabel].filter(Boolean);

  const canDownload = effectiveStatus === 'completed' && !job.localFileUri;
  const canShare = effectiveStatus === 'completed' || Boolean(job.localFileUri);
  const canRetry = effectiveStatus === 'failed';

  return (
    <View
      testID={`history-card-${job.jobId}`}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surfaceSecondary,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${displayName}, ${statusInfo.label}`}
        onPress={onPress}
        style={({ pressed }) => [
          styles.topRow,
          { gap: theme.spacing.md, opacity: pressed ? 0.72 : 1 },
        ]}>
        <FileTypeIcon extension={ext} size="md" />
        <View style={styles.flexOne}>
          <DesignText variant="headingMd" tone="primary" numberOfLines={1}>
            {displayName}
          </DesignText>
          <DesignText variant="bodySm" tone="secondary" numberOfLines={1} style={{ marginTop: 2 }}>
            {metaParts.join(' · ')}
          </DesignText>
        </View>
        <Badge label={statusInfo.label} tone={statusInfo.tone} />
      </Pressable>

      <View style={[styles.actionsRow, { gap: theme.spacing.sm }]}>
        {busy ? (
          <View style={styles.busyWrap}>
            <ActivityIndicator size="small" color={theme.colors.textPrimary} />
          </View>
        ) : (
          <>
            {effectiveStatus === 'completed' && onPreview ? (
              <CompactActionButton
                testID={`history-preview-${job.jobId}`}
                label="Preview"
                onPress={onPreview}
                icon={<Eye size={14} strokeWidth={1.8} color={theme.colors.textPrimary} />}
              />
            ) : null}

            {canDownload ? (
              <CompactActionButton
                testID={`history-download-${job.jobId}`}
                label="Download"
                onPress={onDownload}
                icon={<Download size={14} strokeWidth={1.8} color={theme.colors.textPrimary} />}
              />
            ) : null}

            {canShare ? (
              <CompactActionButton
                testID={`history-share-${job.jobId}`}
                label="Share"
                onPress={onShare}
                icon={<Share2 size={14} strokeWidth={1.8} color={theme.colors.textPrimary} />}
              />
            ) : null}

            {canRetry ? (
              <CompactActionButton
                testID={`history-retry-${job.jobId}`}
                label="Retry"
                onPress={onRetry}
                icon={<RotateCcw size={14} strokeWidth={1.8} color={theme.colors.textPrimary} />}
              />
            ) : null}

            <CompactActionButton
              testID={`history-delete-${job.jobId}`}
              label="Delete"
              tone="danger"
              onPress={onDelete}
              icon={<Trash2 size={14} strokeWidth={1.8} color={theme.colors.error} />}
            />
          </>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  card: {
    borderWidth: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 34,
    gap: 5,
  },
  actionLabel: {
    fontWeight: '600',
  },
  busyWrap: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
