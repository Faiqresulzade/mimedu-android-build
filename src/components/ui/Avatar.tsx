import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fonts, palette } from '../../theme';
import { initials } from '../../lib/format';
import { AppText } from './AppText';

const sizes = {
  sm: { box: 36, font: 12 },
  md: { box: 44, font: 14 },
  lg: { box: 64, font: 20 },
};

interface AvatarProps {
  name: string | null | undefined;
  size?: keyof typeof sizes;
}

export function Avatar({ name, size = 'md' }: AvatarProps) {
  const s = sizes[size];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: s.box, height: s.box, borderRadius: s.box / 2 }]}
    >
      <AppText style={[styles.text, { fontSize: s.font, lineHeight: s.font * 1.3 }]}>
        {initials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: palette.online.bg, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bold, color: palette.brand.blueDark },
});
