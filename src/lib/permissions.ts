import { Alert, Linking, PermissionsAndroid, Platform } from 'react-native';

/**
 * Android runtime kamera icazəsi (Azərbaycan dilində izahla).
 * `react-native-image-picker`-in `launchCamera`-sı manifestdə CAMERA olduqda icazə tələb edir.
 */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const permission = PermissionsAndroid.PERMISSIONS.CAMERA;
  if (await PermissionsAndroid.check(permission)) return true;

  const result = await PermissionsAndroid.request(permission, {
    title: 'Kamera icazəsi',
    message:
      'mimedu.az cavab kartının, sənədin və ya QR kodun şəklini çəkmək üçün kameraya giriş istəyir.',
    buttonPositive: 'İcazə ver',
    buttonNegative: 'İndi yox',
  });

  if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    Alert.alert('Kamera icazəsi bağlıdır', 'Kameranı istifadə etmək üçün tətbiq ayarlarından icazə verin.', [
      { text: 'Ləğv et', style: 'cancel' },
      { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
    ]);
  }
  return false;
}
