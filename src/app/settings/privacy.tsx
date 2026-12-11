import React from 'react';
import { InfoPageScreen } from '@/features/settings/InfoPageScreen';

export default function PrivacyPolicyScreen() {
  return (
    <InfoPageScreen
      title="Privacy Policy"
      subtitle="Convera Data & Retention"
      sections={[
        {
          heading: 'Anonymous Device Identity',
          body: 'Convera operates without user accounts or sign-up. Your device creates a local cryptographic identifier stored inside secure OS hardware storage.',
        },
        {
          heading: '24-Hour Ephemeral Storage',
          body: 'Uploaded source documents and converted outputs are stored privately for up to 24 hours so you can download them, then permanently purged.',
        },
      ]}
    />
  );
}
