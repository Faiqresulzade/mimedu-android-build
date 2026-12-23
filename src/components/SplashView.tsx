import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { fonts, palette } from '../theme';
import { strings } from '../lib/strings';
import { AppText } from './ui';
import { Logo } from './Logo';

/** Sessiya bərpa olunarkən (Keychain; ilk girişdə /auth/me) — native splash-ın davamı. */
export function SplashView() {
  return (
    <View style={styles.root} accessibilityLabel="Yüklənir">
      <Logo size={96} inverted />
      <AppText style={styles.name} maxFontSizeMultiplier={1.2}>
        {strings.appName}
      </AppText>
      <ActivityIndicator color={palette.white} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.brand.blue,
    gap: 14,
  },
  name: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: palette.white, letterSpacing: 1 },
  spinner: { marginTop: 12 },
});
