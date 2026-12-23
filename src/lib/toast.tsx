import React from 'react';
import { StyleSheet, View } from 'react-native';
import Toast, { type ToastConfig } from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText } from '../components/ui/AppText';
import { fonts, palette, radius, shadows } from '../theme';

export type ToastTone = 'info' | 'success' | 'error';

/** Veb-dəki `toast(message)` ilə eyni imza — hər yerdən çağırıla bilər. */
export function toast(message: string, tone: ToastTone = 'info') {
  Toast.show({ type: tone, text1: message, position: 'bottom', visibilityTime: 3000 });
}

const toneIcons: Record<ToastTone, string> = {
  info: 'information-outline',
  success: 'check-circle-outline',
  error: 'alert-circle-outline',
};

function ToastView({ text, tone }: { text?: string; tone: ToastTone }) {
  return (
    <View style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon
        name={toneIcons[tone]}
        size={20}
        color={tone === 'error' ? palette.paid.bg : palette.white}
      />
      <AppText style={styles.text}>{text}</AppText>
    </View>
  );
}

/** Veb `Toast.tsx` görünüşü: tünd göy fon, ağ mətn. */
export const toastConfig: ToastConfig = {
  info: ({ text1 }) => <ToastView text={text1} tone="info" />,
  success: ({ text1 }) => <ToastView text={text1} tone="success" />,
  error: ({ text1 }) => <ToastView text={text1} tone="error" />,
};

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: palette.brand.navy,
    maxWidth: 520,
    ...shadows.toast,
  },
  text: {
    flexShrink: 1,
    color: palette.white,
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
});
