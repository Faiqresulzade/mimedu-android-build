import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button } from './ui';
import { openUrl } from '../lib/openLink';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../lib/social';
import { palette, radius, spacing } from '../theme';

export function InstagramBand() {
  return (
    <View style={styles.box}>
      <AppText variant="h2" style={styles.white}>
        Bizi Instagram-da izləyin
      </AppText>
      <AppText variant="small" style={styles.white}>
        Təlimlərdən görüntülər, müəllimlərin video rəyləri və yeni elanlar ən tez orada paylaşılır.
      </AppText>
      <Button variant="secondary" icon="instagram" onPress={() => openUrl(INSTAGRAM_URL)}>
        {`@${INSTAGRAM_HANDLE}`}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, backgroundColor: palette.brand.blue, padding: spacing.xl, gap: spacing.md },
  white: { color: palette.white },
});
