import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText } from './ui';
import { WEB_ORIGIN } from '../lib/constants';
import { openUrl } from '../lib/openLink';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Qeydiyyat üçün məcburi razılıq — server də yoxlayır (acceptTerms). */
export function TermsCheckbox({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const { app } = useAppTheme();
  const link = (path: string, label: string) => (
    <AppText variant="small" tone="primary" accessibilityRole="link" style={styles.link} onPress={() => openUrl(`${WEB_ORIGIN}${path}`)}>
      {label}
    </AppText>
  );
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="İstifadə şərtləri və Məxfilik siyasəti ilə tanış oldum və razıyam"
      style={styles.row}
    >
      <Icon
        name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={24}
        color={checked ? app.primary : app.muted}
      />
      <AppText variant="small" style={styles.text}>
        {link('/istifade-sertleri', 'İstifadə şərtləri')} və {link('/mexfilik', 'Məxfilik siyasəti')} ilə tanış oldum
        və razıyam.
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  text: { flex: 1 },
  link: { textDecorationLine: 'underline' },
});
