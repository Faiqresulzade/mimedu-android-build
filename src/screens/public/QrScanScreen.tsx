import React, { useCallback, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { StackActions, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { useBarcodeScannerOutput, type Barcode } from 'react-native-vision-camera-barcode-scanner';
import HapticFeedback from 'react-native-haptic-feedback';
import { AppText, Button, EmptyState } from '../../components/ui';
import { ScreenScroll } from '../../components/ScreenScroll';
import { extractCertificateCode } from '../../lib/certificateCode';
import { toast } from '../../lib/toast';
import { palette, radius, spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

const FORMATS = ['qr-code'] as const;

/** Sertifikatdakı QR-ı kamera ilə oxuyub yoxlama ekranına keçir. */
export function QrScanScreen({ navigation }: RootStackScreenProps<'QrScan'>) {
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const handled = useRef(false);
  const lastInvalid = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      handled.current = false;
      const subscription = AppState.addEventListener('change', state => setAppActive(state === 'active'));
      return () => subscription.remove();
    }, []),
  );

  const onBarcodeScanned = useCallback(
    (barcodes: Barcode[]) => {
      if (handled.current) return;
      for (const barcode of barcodes) {
        const raw = barcode.rawValue ?? barcode.displayValue;
        const code = extractCertificateCode(raw);
        if (code) {
          handled.current = true;
          HapticFeedback.trigger('notificationSuccess');
          navigation.dispatch(StackActions.replace('CertificateVerify', { code }));
          return;
        }
        if (raw && raw !== lastInvalid.current) {
          lastInvalid.current = raw;
          toast('Bu QR kod mimedu.az sertifikatına aid deyil.');
        }
      }
    },
    [navigation],
  );

  const scanner = useBarcodeScannerOutput({
    barcodeFormats: FORMATS as unknown as Parameters<typeof useBarcodeScannerOutput>[0]['barcodeFormats'],
    onBarcodeScanned,
    onError: () => toast('Kamera ilə skan alınmadı.', 'error'),
  });

  async function askPermission() {
    const granted = await requestPermission();
    if (!granted && !canRequestPermission) Linking.openSettings();
  }

  if (!hasPermission) {
    return (
      <ScreenScroll>
        <EmptyState
          icon="camera-outline"
          title="Kamera icazəsi lazımdır"
          text="Sertifikatdakı QR kodu oxumaq üçün mimedu.az kameraya giriş istəyir. Şəkillər heç yerdə saxlanılmır."
          action={
            <Button icon="camera" onPress={askPermission}>
              Kameraya icazə ver
            </Button>
          }
        />
        <Button variant="ghost" onPress={() => navigation.goBack()}>
          Kodu əl ilə yaz
        </Button>
      </ScreenScroll>
    );
  }

  if (!device) {
    return (
      <ScreenScroll>
        <EmptyState icon="camera-off" title="Kamera tapılmadı" text="Bu cihazda arxa kamera əlçatan deyil." />
      </ScreenScroll>
    );
  }

  return (
    <View style={styles.root}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isFocused && appActive}
        outputs={[scanner]}
      />
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.frame} accessibilityLabel="QR kodu çərçivəyə yerləşdirin" />
        <View style={styles.hint}>
          <AppText tone="onPrimary" align="center">
            Sertifikatın küncündəki QR kodu çərçivəyə yerləşdirin
          </AppText>
        </View>
        <Button variant="secondary" onPress={() => navigation.goBack()}>
          Kodu əl ilə yaz
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, padding: spacing.xl },
  frame: {
    width: 240,
    height: 240,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: palette.white,
  },
  hint: { backgroundColor: 'rgba(16,36,61,0.7)', borderRadius: radius.md, padding: spacing.md },
});
