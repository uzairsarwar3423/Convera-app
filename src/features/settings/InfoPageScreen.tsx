import React from 'react';
import { useRouter } from 'expo-router';

import {
  DesignText,
  NavigationHeader,
  ScreenContainer,
  ScrollContainer,
  SectionContainer,
} from '@/components';

export interface InfoSection {
  heading: string;
  body: string;
}

export interface InfoPageScreenProps {
  title: string;
  subtitle?: string;
  sections: readonly InfoSection[];
}

export function InfoPageScreen({ title, subtitle, sections }: InfoPageScreenProps) {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/settings');
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <NavigationHeader title={title} subtitle={subtitle} onBack={handleBack} showBorder />
      <ScrollContainer>
        {sections.map((section) => (
          <SectionContainer key={section.heading} gap={6}>
            <DesignText variant="headingMd" tone="primary">
              {section.heading}
            </DesignText>
            <DesignText variant="bodyMd" tone="secondary">
              {section.body}
            </DesignText>
          </SectionContainer>
        ))}
      </ScrollContainer>
    </ScreenContainer>
  );
}
