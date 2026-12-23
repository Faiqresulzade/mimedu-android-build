import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button } from '../ui';
import { useKsqQuota } from '../../hooks/useKsqQuota';
import { openUrl } from '../../lib/openLink';
import { WHATSAPP_URL } from '../../lib/social';
import { palette, spacing } from '../../theme';
import type { AiFeatureKey, AiFeatureQuota } from '../../types';

function exhaustedText(item: AiFeatureQuota) {
  switch (item.feature) {
    case 'card':
      return 'Bu ayın kart limiti bitdi, gələn ayın 1-də yenilənəcək. Cavabları əllə qeyd edə bilərsiniz.';
    case 'openGrade':
      return 'Pulsuz yoxlamalarınız bitdi. Balı əllə yaza bilərsiniz.';
    case 'solve':
      return 'Sual vərəqindən açar çıxarmaq üçün pulsuz limitiniz bitdi. Açarı əllə qeyd edə bilərsiniz.';
    default:
      return `Bu ay üçün "${item.label}" limiti bitdi, gələn ayın 1-də yenilənəcək. Məlumatı əllə daxil edə bilərsiniz.`;
  }
}

/** AI düyməsinin yanındakı qeyd: qalan say və ya limit bitəndə nə etmək lazım olduğu. */
export function QuotaNote({ feature }: { feature: AiFeatureKey }) {
  const { quota } = useKsqQuota();
  if (!quota) return null;

  if (quota.globalPaused) {
    return (
      <AppText variant="small" style={styles.warn}>
        {quota.budgetPaused
          ? 'AI funksiyaları bu ay üçün dayandırılıb, gələn ayın 1-də bərpa olunacaq.'
          : 'Bu gün AI funksiyaları müvəqqəti dayandırılıb, sabah bərpa olunacaq.'}{' '}
        Cavabları və balları əllə qeyd edə bilərsiniz.
      </AppText>
    );
  }
  if (quota.unlimited) {
    return (
      <AppText variant="caption" tone="faint">
        Admin hesabı: limitsiz
      </AppText>
    );
  }
  const item = quota.features.find(f => f.feature === feature);
  if (!item) return null;

  if (item.remaining <= 0) {
    return (
      <View style={styles.box}>
        <AppText variant="small" style={styles.warn}>
          {exhaustedText(item)}
        </AppText>
        {item.feature === 'openGrade' || item.feature === 'solve' ? (
          <Button
            size="sm"
            variant="ghost"
            icon="whatsapp"
            onPress={() => openUrl(WHATSAPP_URL)}
          >
            Bizimlə əlaqə
          </Button>
        ) : null}
      </View>
    );
  }
  return (
    <AppText variant="caption" tone="muted">
      {item.period === 'month'
        ? `Bu ay ${item.label.toLocaleLowerCase('az')}`
        : item.label}
      : {item.remaining}/{item.limit} qalıb
    </AppText>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
  warn: { color: palette.paid.text },
});
