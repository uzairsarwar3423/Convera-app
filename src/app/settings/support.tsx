import React from 'react';
import { InfoPageScreen } from '@/features/settings/InfoPageScreen';

export default function SupportScreen() {
  return (
    <InfoPageScreen
      title="Help & Support"
      subtitle="Convera Utility"
      sections={[
        {
          heading: 'Common Tips',
          body: 'Make sure PDFs are not already password-locked before merging, splitting, compressing, or converting them to Word/Excel.',
        },
        {
          heading: 'Local Cache & File Expiry',
          body: 'Files downloaded to your device stay accessible locally even after the 24-hour server retention window expires.',
        },
      ]}
    />
  );
}
