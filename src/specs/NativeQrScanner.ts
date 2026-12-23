import { TurboModuleRegistry, type TurboModule } from 'react-native';

/** Google Play xidmətlərinin hazır QR skaneri — tətbiqə kamera kitabxanası əlavə etmir, kamera icazəsi istəmir. */
export interface Spec extends TurboModule {
  /** Oxunan mətn; istifadəçi bağlayanda `null`. */
  scan(): Promise<string | null>;
}

export default TurboModuleRegistry.get<Spec>('NativeQrScanner');
