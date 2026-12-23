import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { fonts, palette, radius } from '../../theme';
import { formatPrice, trainingFormatLabel, upperAz } from '../../lib/format';
import type { TrainingFormat } from '../../types';
import { AppText } from './AppText';

const formatTones: Record<TrainingFormat, { bg: string; text: string }> = {
  Live: palette.live,
  Online: palette.online,
  Video: palette.video,
  Hybrid: palette.paid,
};

export function FormatBadge({ format }: { format: TrainingFormat }) {
  // Naməlum (gələcək) format tətbiqi çökdürməsin.
  const tone = formatTones[format] ?? palette.online;
  return (
    <View style={[styles.format, { backgroundColor: tone.bg }]}>
      <AppText style={[styles.formatText, { color: tone.text }]}>
        {upperAz(trainingFormatLabel(format))}
      </AppText>
    </View>
  );
}

export type StatusTone = 'paid' | 'free' | 'danger' | 'neutral' | 'info';

const statusTones: Record<StatusTone, { bg: string; text: string }> = {
  paid: palette.paid,
  free: palette.free,
  danger: palette.danger,
  neutral: { bg: palette.brand.chipBg, text: palette.brand.muted },
  info: palette.online,
};

export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: StatusTone;
  children: ReactNode;
}) {
  const t = statusTones[tone];
  return (
    <View style={[styles.status, { backgroundColor: t.bg }]}>
      <AppText style={[styles.statusText, { color: t.text }]}>{children}</AppText>
    </View>
  );
}

export function PriceBadge({ isPaid, price }: { isPaid: boolean; price: number }) {
  return (
    <StatusBadge tone={isPaid ? 'paid' : 'free'}>
      {isPaid ? formatPrice(price) : 'Pulsuz'}
    </StatusBadge>
  );
}

const styles = StyleSheet.create({
  format: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  formatText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9 },
  status: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  statusText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17 },
});
