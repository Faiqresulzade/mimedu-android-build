import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StackActions } from '@react-navigation/native';
import HapticFeedback from 'react-native-haptic-feedback';
import { Button, EmptyState, Spinner } from '../../components/ui';
import { ScreenScroll } from '../../components/ScreenScroll';
import { extractCertificateCode } from '../../lib/certificateCode';
import NativeQrScanner from '../../specs/NativeQrScanner';
import type { RootStackScreenProps } from '../../navigation/types';

const FAILED = 'Skaner açılmadı. İlk dəfə hazırlanması bir neçə dəqiqə çəkə bilər — bir az sonra yenidən yoxlayın və ya kodu əl ilə yazın.';

/** Sertifikatdakı QR-ı Google-un hazır skaneri ilə oxuyub yoxlama ekranına keçir. */
export function QrScanScreen({ navigation }: RootStackScreenProps<'QrScan'>) {
  const [problem, setProblem] = useState<string | null>(null);
  const active = useRef(true);

  const scan = useCallback(async () => {
    setProblem(null);
    try {
      if (!NativeQrScanner) throw new Error('scanner unavailable');
      const raw = await NativeQrScanner.scan();
      if (!active.current) return;
      if (raw === null) {
        navigation.goBack();
        return;
      }
      const code = extractCertificateCode(raw);
      if (!code) {
        setProblem('Bu QR kod mimedu.az sertifikatına aid deyil.');
        return;
      }
      HapticFeedback.trigger('notificationSuccess');
      navigation.dispatch(StackActions.replace('CertificateVerify', { code }));
    } catch {
      if (active.current) setProblem(FAILED);
    }
  }, [navigation]);

  useEffect(() => {
    active.current = true;
    scan();
    return () => {
      active.current = false;
    };
  }, [scan]);

  if (!problem) return <Spinner />;

  return (
    <ScreenScroll>
      <EmptyState
        icon="qrcode-scan"
        title="QR kod oxunmadı"
        text={problem}
        action={
          <Button icon="qrcode-scan" onPress={scan}>
            Yenidən skan et
          </Button>
        }
      />
      <Button variant="ghost" onPress={() => navigation.goBack()}>
        Kodu əl ilə yaz
      </Button>
    </ScreenScroll>
  );
}
