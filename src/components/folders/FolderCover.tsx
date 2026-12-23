import React from 'react';
import { StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText } from '../ui';
import { fonts, palette, radius, spacing } from '../../theme';
import type { TeacherFolder } from '../../types';

/** Posteri yüklənməyən qovluq üçün 4:5 üzlük. */
export function FolderCover({ folder }: { folder: TeacherFolder }) {
  return (
    <View style={styles.cover}>
      <View style={styles.top}>
        <View style={styles.subject}>
          <AppText variant="small" style={styles.white}>
            {folder.subject}
          </AppText>
        </View>
        <Icon name="folder-outline" size={44} color="rgba(255,255,255,0.7)" />
      </View>
      <View style={styles.bottom}>
        <AppText style={styles.name} numberOfLines={5}>
          {folder.name}
        </AppText>
        {folder.contents.slice(0, 4).map((line, index) => (
          <AppText key={index} variant="small" numberOfLines={1} style={styles.line}>
            • {line}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: radius.md,
    backgroundColor: palette.brand.blue,
    padding: spacing.xl,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  subject: { borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 4 },
  white: { color: palette.white, fontFamily: fonts.semibold },
  bottom: { gap: 6 },
  name: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: palette.white },
  line: { color: 'rgba(255,255,255,0.85)' },
});
