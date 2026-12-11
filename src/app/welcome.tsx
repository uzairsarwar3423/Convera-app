import React from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  ConveraBrandMark,
  DesignText,
  FadeInSection,
  PrimaryButton,
  ScreenContainer,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';
import { useAppStore } from '@/store/app.store';

const CORE_PILLS = ['14 Tools', 'Fast & Private', 'No Sign-Up'] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const { theme } = useDesignTheme();
  const { triggerLightImpact } = useHaptics();
  const { isSmallPhone, horizontalPadding } = useResponsiveLayout();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const handleGetStarted = () => {
    triggerLightImpact();
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: isSmallPhone ? theme.spacing.xl : theme.spacing.xxl,
            paddingBottom: theme.spacing.xl,
          },
        ]}>
        <FadeInSection style={styles.heroCenter}>
          <ConveraBrandMark size={54} borderRadius={16} />

          <View style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
            <DesignText variant={isSmallPhone ? 'headingXl' : 'displayHero'} tone="primary">
              Everything You Need. One Place.
            </DesignText>
            <DesignText variant="bodyMd" tone="secondary">
              Convert, manage, and organize your files effortlessly with powerful tools designed for
              speed and simplicity.
            </DesignText>
          </View>

          <View style={[styles.pillsRow, { marginTop: theme.spacing.xl, gap: theme.spacing.sm }]}>
            {CORE_PILLS.map((pill) => (
              <View
                key={pill}
                style={[
                  styles.pill,
                  {
                    backgroundColor: theme.colors.surfaceSecondary,
                    borderRadius: theme.radius.full,
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.xs + 2,
                  },
                ]}>
                <DesignText variant="caption" tone="secondary">
                  {pill}
                </DesignText>
              </View>
            ))}
          </View>
        </FadeInSection>

        <View style={styles.footerSection}>
          <PrimaryButton label="Get Started" onPress={handleGetStarted} />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroCenter: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  pill: {},
  footerSection: {
    width: '100%',
    paddingTop: 24,
  },
});
