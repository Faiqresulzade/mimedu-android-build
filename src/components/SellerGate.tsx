import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { SellerState } from '../hooks/useSellerState';
import { palette, radius, spacing } from '../theme';
import { AppText, Button } from './ui';

/** Ödənişli satış seçiləndə, təsdiq yoxdursa, nə etmək lazım olduğunu deyir. */
export function SellerGate({ state }: { state: SellerState }) {
  const navigation = useNavigation();
  if (state === 'Approved' || state === 'loading') return null;
  return (
    <View style={styles.box}>
      <AppText variant="small" style={styles.text}>
        {state === 'Pending'
          ? 'Sənədiniz yoxlanılır. Təsdiqdən sonra ödənişli material sata biləcəksiniz. Gözləmədən indi pulsuz paylaşa bilərsiniz.'
          : 'Ödənişli satış üçün bir dəfə müəllim təsdiqindən keçmək lazımdır: diplomun şəkli kifayətdir, 2–3 dəqiqə çəkir. Pulsuz material üçün lazım deyil.'}
      </AppText>
      {state !== 'Pending' ? (
        <Button size="sm" variant="secondary" onPress={() => navigation.navigate('TeacherVerification')}>
          Təsdiqdən keç
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, backgroundColor: palette.paid.bg, padding: spacing.lg, gap: spacing.md },
  text: { color: palette.paid.text },
});
