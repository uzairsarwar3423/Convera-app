import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { useDesignTheme } from '@/design-system';
import { Badge, type BadgeTone } from '@/components/ui/primitives';
import { DesignText } from '@/components/ui/Text';

interface SurfaceCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function SurfaceCard({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: SurfaceCardProps) {
  const { theme } = useDesignTheme();

  if (!onPress) {
    return (
      <View
        testID={testID}
        style={[
          styles.cardBase,
          {
            backgroundColor: theme.colors.surfaceSecondary,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.lg,
          },
          style,
        ]}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardBase,
        {
          backgroundColor: pressed ? theme.colors.surfaceElevated : theme.colors.surfaceSecondary,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          transform: [{ scale: pressed ? theme.motion.pressScale : 1 }],
        },
        style,
      ]}>
      {children}
    </Pressable>
  );
}

export interface ToolCardProps {
  title: string;
  formatPair: string;
  description?: string;
  icon: React.ReactNode;
  onPress: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Monochrome 2-column grid tool card with icon container, title, and format indicator.
 */
export const ToolCard = React.memo(function ToolCard({
  title,
  formatPair,
  description,
  icon,
  onPress,
  testID,
  style,
}: ToolCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard
      testID={testID}
      onPress={onPress}
      accessibilityLabel={`${title}, ${formatPair}`}
      accessibilityHint={description}
      style={[styles.toolCard, style]}>
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: 10,
          },
        ]}>
        {icon}
      </View>
      <View style={{ marginTop: theme.spacing.md, gap: 3 }}>
        <DesignText variant="headingMd" tone="primary" numberOfLines={2}>
          {title}
        </DesignText>
        <DesignText variant="caption" tone="secondary" numberOfLines={1}>
          {formatPair}
        </DesignText>
      </View>
    </SurfaceCard>
  );
});

export interface FeaturedToolCardProps {
  title: string;
  subtitle: string;
  formatPair: string;
  icon: React.ReactNode;
  onPress: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export const FeaturedToolCard = React.memo(function FeaturedToolCard({
  title,
  subtitle,
  formatPair,
  icon,
  onPress,
  testID,
  style,
}: FeaturedToolCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard
      testID={testID}
      onPress={onPress}
      accessibilityLabel={`${title}, ${subtitle}`}
      style={[styles.featuredCard, style]}>
      <View style={styles.featuredTopRow}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderRadius: 10,
            },
          ]}>
          {icon}
        </View>
        {formatPair ? <Badge label={formatPair} tone="neutral" /> : null}
      </View>
      <View style={{ marginTop: theme.spacing.md, gap: theme.spacing.xs }}>
        <DesignText variant="headingMd" tone="primary" numberOfLines={1}>
          {title}
        </DesignText>
        <DesignText variant="bodySm" tone="secondary" numberOfLines={2}>
          {subtitle}
        </DesignText>
      </View>
    </SurfaceCard>
  );
});

export interface CategoryCardProps {
  title: string;
  toolCount: number;
  description: string;
  icon: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export const CategoryCard = React.memo(function CategoryCard({
  title,
  toolCount,
  description,
  icon,
  onPress,
  style,
}: CategoryCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard
      onPress={onPress}
      accessibilityLabel={`${title}, ${toolCount} tools`}
      style={style}>
      <View style={[styles.rowBetween, { gap: theme.spacing.md }]}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderRadius: 10,
            },
          ]}>
          {icon}
        </View>
        <View style={styles.flexOne}>
          <View style={[styles.rowStart, { gap: theme.spacing.sm }]}>
            <DesignText variant="headingMd" tone="primary">
              {title}
            </DesignText>
            <Badge label={`${toolCount}`} tone="neutral" />
          </View>
          <DesignText variant="bodySm" tone="secondary" numberOfLines={1} style={{ marginTop: 2 }}>
            {description}
          </DesignText>
        </View>
        <ChevronRight size={18} strokeWidth={1.5} color={theme.colors.textMuted} />
      </View>
    </SurfaceCard>
  );
});

export interface RecentFileCardProps {
  filename: string;
  conversionLabel: string;
  timestampLabel: string;
  statusLabel: string;
  statusTone?: BadgeTone;
  leadingBadge?: React.ReactNode;
  trailingAction?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const RecentFileCard = React.memo(function RecentFileCard({
  filename,
  conversionLabel,
  timestampLabel,
  statusLabel,
  statusTone = 'neutral',
  leadingBadge,
  trailingAction,
  onPress,
  style,
}: RecentFileCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard
      onPress={onPress}
      accessibilityLabel={`${filename}, ${conversionLabel}, ${statusLabel}`}
      style={[{ padding: theme.spacing.md }, style]}>
      <View style={[styles.rowBetween, { gap: theme.spacing.md }]}>
        {leadingBadge}
        <View style={styles.flexOne}>
          <DesignText variant="headingMd" tone="primary" numberOfLines={1}>
            {filename}
          </DesignText>
          <DesignText variant="bodySm" tone="secondary" numberOfLines={1} style={{ marginTop: 2 }}>
            {conversionLabel} · {timestampLabel}
          </DesignText>
        </View>
        <Badge label={statusLabel} tone={statusTone} />
        {trailingAction}
      </View>
    </SurfaceCard>
  );
});

export interface FileInformationItem {
  label: string;
  value: string;
}

export interface FileInformationCardProps {
  title?: string;
  items: readonly FileInformationItem[];
  style?: StyleProp<ViewStyle>;
}

export function FileInformationCard({ title, items, style }: FileInformationCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard style={[{ gap: theme.spacing.sm }, style]}>
      {title ? (
        <DesignText variant="bodySm" tone="secondary" style={styles.infoTitle}>
          {title}
        </DesignText>
      ) : null}
      {items.map((item) => (
        <View key={item.label} style={styles.rowBetween}>
          <DesignText variant="bodySm" tone="secondary">
            {item.label}
          </DesignText>
          <DesignText variant="metaMono" tone="primary">
            {item.value}
          </DesignText>
        </View>
      ))}
    </SurfaceCard>
  );
}

export interface ActionCardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ActionCard({
  title,
  description,
  icon,
  trailing,
  onPress,
  style,
}: ActionCardProps) {
  const { theme } = useDesignTheme();

  return (
    <SurfaceCard onPress={onPress} accessibilityLabel={title} style={style}>
      <View style={[styles.rowBetween, { gap: theme.spacing.md }]}>
        {icon ? (
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderRadius: 10,
                borderColor: theme.colors.border,
              },
            ]}>
            {icon}
          </View>
        ) : null}
        <View style={styles.flexOne}>
          <DesignText variant="headingMd" tone="primary">
            {title}
          </DesignText>
          <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
            {description}
          </DesignText>
        </View>
        {trailing ??
          (onPress ? (
            <ChevronRight size={18} strokeWidth={1.5} color={theme.colors.textMuted} />
          ) : null)}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  cardBase: {
    borderWidth: 0,
  },
  toolCard: {
    minHeight: 118,
    justifyContent: 'space-between',
  },
  featuredCard: {
    width: 224,
    justifyContent: 'space-between',
  },
  featuredTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
  infoTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
});
