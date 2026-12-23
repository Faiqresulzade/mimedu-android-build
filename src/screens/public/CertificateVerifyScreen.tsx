import React from 'react';
import { AppText } from '../../components/ui';
import { CertificateCheck } from '../../components/CertificateCheck';
import { ScreenScroll } from '../../components/ScreenScroll';
import type { RootStackScreenProps } from '../../navigation/types';

/**
 * Sertifikatdakı QR (`https://mimedu.az/sertifikat-yoxla/:code`) bu ekranı açır.
 * Kod əl ilə də yazıla və ya kamera ilə skan edilə bilər. Publikdir.
 */
export function CertificateVerifyScreen({ navigation, route }: RootStackScreenProps<'CertificateVerify'>) {
  const code = route.params?.code;

  return (
    <ScreenScroll>
      <AppText variant="small" tone="muted">
        Sertifikatın aşağı sağ küncündəki kodu daxil edin və ya QR kodu skan edin. Yoxlama üçün hesab
        lazım deyil — məktəb rəhbərliyi də istifadə edə bilər.
      </AppText>
      <CertificateCheck
        key={code ?? 'manual'}
        initialCode={code}
        onScanQr={() => navigation.navigate('QrScan')}
      />
    </ScreenScroll>
  );
}
