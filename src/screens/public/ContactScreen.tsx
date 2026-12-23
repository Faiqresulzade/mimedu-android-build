import React from 'react';
import { StyleSheet } from 'react-native';
import { AppText, Button, Card } from '../../components/ui';
import { InfoRows } from '../../components/InfoRows';
import { ScreenScroll } from '../../components/ScreenScroll';
import {
  RESPONSE_DAYS,
  SELLER_ADDRESS,
  SELLER_NAME,
  SELLER_PHONE,
  SELLER_PHONE_HREF,
  SELLER_VOEN,
  SUPPORT_EMAIL,
  SUPPORT_HOURS,
} from '../../lib/legal';
import { openUrl } from '../../lib/openLink';
import { WHATSAPP_URL } from '../../lib/social';
import { spacing } from '../../theme';

export function ContactScreen() {
  return (
    <ScreenScroll>
      <AppText>
        Sual və şikayətiniz üçün bizə yazın və ya zəng edin. Sifarişlə bağlı müraciətdə sifariş nömrəsini (məs.
        MIM-1234) qeyd edin.
      </AppText>
      <Button fullWidth icon="whatsapp" onPress={() => openUrl(WHATSAPP_URL)}>
        WhatsApp-da yaz
      </Button>
      <Button fullWidth variant="secondary" icon="phone-outline" onPress={() => openUrl(`tel:${SELLER_PHONE_HREF}`)}>
        {SELLER_PHONE}
      </Button>
      <Button fullWidth variant="secondary" icon="email-outline" onPress={() => openUrl(`mailto:${SUPPORT_EMAIL}`)}>
        {SUPPORT_EMAIL}
      </Button>
      <Card style={styles.card}>
        <AppText variant="h3">Rekvizitlər</AppText>
        <InfoRows
          rows={[
            ['Satıcı', SELLER_NAME],
            ['VÖEN', SELLER_VOEN],
            ['Hüquqi ünvan', SELLER_ADDRESS],
            ['İş saatları', SUPPORT_HOURS],
          ]}
        />
        <AppText variant="small" tone="muted">
          E-poçtla müraciətlərə {RESPONSE_DAYS} iş günü ərzində cavab veririk.
        </AppText>
      </Card>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
