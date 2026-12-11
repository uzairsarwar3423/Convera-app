import React from 'react';
import { InfoPageScreen } from '@/features/settings/InfoPageScreen';

export default function TermsOfServiceScreen() {
  return (
    <InfoPageScreen
      title="Terms of Service"
      subtitle="Convera Usage Terms"
      sections={[
        {
          heading: 'Permitted Document Processing',
          body: 'Convera provides file conversion and PDF utilities for lawful personal and business document workflows within published size and page limits.',
        },
        {
          heading: 'Password Protection Notice',
          body: 'Passwords applied via Protect PDF are never stored on Convera servers. Forgotten passwords cannot be recovered.',
        },
      ]}
    />
  );
}
