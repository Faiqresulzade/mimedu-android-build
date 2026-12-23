import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '../../components/ui';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAuth } from '../../hooks/useAuth';
import { InstagramBand } from '../../components/InstagramBand';
import { Testimonials } from '../../components/Testimonials';
import { BRAND_FULL_NAME, MERCHANT_NAME } from '../../lib/legal';
import { aboutSteps } from '../../lib/staticContent';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RootStackScreenProps } from '../../navigation/types';

export function AboutScreen({ navigation }: RootStackScreenProps<'About'>) {
  const { app } = useAppTheme();
  const { isAuthenticated } = useAuth();

  return (
    <ScreenScroll>
      <AppText>
        {MERCHANT_NAME} — {BRAND_FULL_NAME} (MİM) platformasıdır. Müəllimlər üçün təlimlər, seminarlar, sınaqlar və
        resurs bankı bir yerdədir: müəllim öyrəndiyini materiala, materialı isə gəlirə çevirir.
      </AppText>

      <AppText variant="h2" accessibilityRole="header">
        5 addım, bir dövrə
      </AppText>
      {aboutSteps.map(step => (
        <Card key={step.number} style={styles.step}>
          <AppText style={[styles.number, { color: app.primary }]}>{step.number}</AppText>
          <AppText variant="h3">{step.title}</AppText>
          <AppText variant="small" tone="muted">
            {step.text}
          </AppText>
        </Card>
      ))}

      <Card style={styles.step}>
        <AppText variant="h2" accessibilityRole="header">
          Komissiya şərtləri
        </AppText>
        <AppText variant="small">
          Ödənişli materialın satışından əldə olunan məbləğin{' '}
          <AppText variant="small" style={styles.bold}>80%-i müəllifə</AppText> hesablanır,{' '}
          <AppText variant="small" style={styles.bold}>20%-i platforma komissiyasıdır</AppText>. Aylıq abunə
          haqqı və yükləmə haqqı yoxdur — yalnız real satışdan komissiya tutulur.
          Müəllifin payından qanunla nəzərdə tutulan vergi və sosial ayırmalar tutulur, qalan məbləğ hesabına köçürülür.
        </AppText>

        <View style={styles.tiles}>
          <Tile value="80%" label="Müəllifin payı (vergidən əvvəl)" bg={palette.free.bg} color={palette.free.text} />
          <Tile value="20%" label="Platforma komissiyası" bg={palette.online.bg} color={palette.online.text} />
          <Tile value="0 ₼" label="Aylıq abunə" bg={palette.brand.chipBg} color={palette.brand.navy} />
        </View>

        <AppText variant="small" tone="muted">
          Yüklənən hər material moderasiya növbəsinə düşür. Fənn üzrə moderator 48 saat içində
          təsdiqləyir və ya səbəbini yazaraq geri qaytarır.
        </AppText>

        {!isAuthenticated ? (
          <Button onPress={() => navigation.navigate('Register')}>Müəllif hesabı aç</Button>
        ) : null}
      </Card>

      <Testimonials />
      <InstagramBand />
      <Button fullWidth variant="secondary" onPress={() => navigation.navigate('Contact')}>
        Rekvizitlər və əlaqə
      </Button>
    </ScreenScroll>
  );
}

function Tile({ value, label, bg, color }: { value: string; label: string; bg: string; color: string }) {
  return (
    <View style={[styles.tile, { backgroundColor: bg }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText style={[styles.tileValue, { color }]}>{value}</AppText>
      <AppText variant="caption" style={{ color }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: spacing.sm },
  number: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30 },
  bold: { fontFamily: fonts.bold },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.sm },
  tile: { flexGrow: 1, flexBasis: 90, borderRadius: radius.md, padding: spacing.lg, gap: 2 },
  tileValue: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
});
