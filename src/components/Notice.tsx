import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './ui';
import { fonts, palette, radius } from '../theme';

type NoticeTone = 'neutral' | 'danger' | 'success' | 'info';

const tones: Record<NoticeTone, { bg: string; text: string }> = {
  neutral: { bg: palette.brand.chipBg, text: palette.brand.slate },
  danger: palette.danger,
  success: palette.free,
  info: palette.online,
};

/** Veb-dəki `rounded-xl bg-… px-4 py-3 text-sm` məlumat qutuları. */
export function Notice({ tone = 'neutral', title, text }: { tone?: NoticeTone; title?: string; text: string }) {
  const t = tones[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      {title ? <AppText style={[styles.title, { color: t.text }]}>{title}</AppText> : null}
      <AppText variant="small" style={{ color: t.text }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
  title: { fontFamily: fonts.semibold, fontSize: 15 },
});
