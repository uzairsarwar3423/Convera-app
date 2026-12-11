import React from 'react';
import Constants from 'expo-constants';

import { InfoPageScreen } from '@/features/settings/InfoPageScreen';

export default function AboutConveraScreen() {
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <InfoPageScreen
      title="About Convera"
      subtitle={`Version ${appVersion}`}
      sections={[
        {
          heading: 'Every File. One Place.',
          body: 'Convera brings document conversion, image conversion, spreadsheet export, and PDF tools together in a single fast mobile utility.',
        },
        {
          heading: 'Privacy-First Architecture',
          body: 'No accounts required. Requests are authenticated using a local cryptographic device key, and remote files are purged automatically within 24 hours.',
        },
        {
          heading: 'Application Details',
          body: `Convera Mobile v${appVersion} — 14 document & PDF utilities powered by isolated cloud workers.`,
        },
      ]}
    />
  );
}
