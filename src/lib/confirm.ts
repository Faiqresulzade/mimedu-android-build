import { Alert } from 'react-native';

/** Təsdiq pəncərəsi — `window.confirm`-in qarşılığı. */
export function confirm(title: string, text: string, ok: string, destructive = true): Promise<boolean> {
  return new Promise(resolve => {
    Alert.alert(
      title,
      text,
      [
        { text: 'Ləğv et', style: 'cancel', onPress: () => resolve(false) },
        { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
