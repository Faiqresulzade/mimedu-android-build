import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { radius, spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './ui';
import { upperAz } from '../lib/format';

export interface MenuItem {
  key: string;
  label: string;
  icon: string;
  hint?: string;
  onPress: () => void;
}

/** Profil tipli siyahı: başlıq + ikonlu sətirlər qrupu. */
export function MenuList({ title, items }: { title?: string; items: MenuItem[] }) {
  const { app } = useAppTheme();

  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="caption" tone="muted" style={styles.title} accessibilityRole="header">
          {upperAz(title)}
        </AppText>
      ) : null}
      <View style={[styles.group, { backgroundColor: app.surface, borderColor: app.border }]}>
        {items.map((item, index) => (
          <Pressable
            key={item.key}
            onPress={item.onPress}
            accessibilityRole="button"
            accessibilityLabel={item.hint ? `${item.label}. ${item.hint}` : item.label}
            style={({ pressed }) => [
              styles.row,
              index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: app.border },
              pressed && { backgroundColor: app.hoverBg },
            ]}
          >
            <Icon name={item.icon} size={22} color={app.primary} />
            <View style={styles.texts}>
              <AppText variant="bodyMedium" tone="heading">
                {item.label}
              </AppText>
              {item.hint ? (
                <AppText variant="caption" tone="muted">
                  {item.hint}
                </AppText>
              ) : null}
            </View>
            <Icon name="chevron-right" size={22} color={app.faint} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: { letterSpacing: 0.8, paddingHorizontal: spacing.xs },
  group: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  texts: { flex: 1, gap: 2 },
});
