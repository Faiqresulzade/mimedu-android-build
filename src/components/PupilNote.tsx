import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button } from './ui';
import { openUrl } from '../lib/openLink';
import { WHATSAPP_URL } from '../lib/social';
import { spacing } from '../theme';

/** Səhvən "Şagirdəm" seçən müəllim üçün — hesab növünü yalnız admin dəyişir. */
export function PupilNote() {
  return (
    <View style={styles.box}>
      <AppText variant="small" tone="muted">
        Müəllimsiniz və səhvən şagird seçmisiniz? Bizə yazın, hesabınızı müəllim hesabına çevirək.
      </AppText>
      <Button size="sm" variant="secondary" icon="whatsapp" onPress={() => openUrl(WHATSAPP_URL)}>
        WhatsApp-da yazın
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.sm, alignItems: 'flex-start' } });
