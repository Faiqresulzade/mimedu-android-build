import React from 'react';
import { StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText } from './ui';
import { fonts, palette, radius } from '../theme';

/** İxtisası admin tərəfindən yoxlanmış müəllim. `compact` — kartda yalnız nişan. */
export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  const icon = (
    <Icon
      name="check-decagram"
      size={compact ? 16 : 14}
      color={palette.free.text}
      accessibilityLabel={compact ? 'Təsdiqlənmiş müəllim' : undefined}
    />
  );
  if (compact) return icon;
  return (
    <View style={styles.badge}>
      {icon}
      <AppText style={styles.text}>Təsdiqlənmiş müəllim</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.free.bg,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: palette.free.text },
});
