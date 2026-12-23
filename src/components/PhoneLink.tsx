import React from 'react';
import { AppText } from './ui';
import { formatPhone } from '../lib/format';
import { openUrl } from '../lib/openLink';

/** Nömrəyə toxunanda zəng açılır. */
export function PhoneLink({ phone }: { phone?: string | null }) {
  return phone ? (
    <AppText variant="small" tone="primary" accessibilityRole="link" onPress={() => openUrl(`tel:${phone}`)}>
      {formatPhone(phone)}
    </AppText>
  ) : (
    <AppText variant="small" tone="muted">
      nömrə yoxdur
    </AppText>
  );
}
