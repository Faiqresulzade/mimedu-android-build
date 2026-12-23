import { useCallback } from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';
import type { RedirectTarget } from '../navigation/types';

/**
 * Uğurlu girişdən sonra: qorunan ekrandan gəlibsə ora qaytar, yoxsa login modalını bağla.
 */
export function useAuthRedirect(redirect: RedirectTarget | undefined) {
  const navigation = useNavigation();

  return useCallback(() => {
    if (redirect) {
      navigation.dispatch(StackActions.replace(redirect.name, redirect.params));
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.dispatch(StackActions.replace('Main', { screen: 'Profile' }));
    }
  }, [navigation, redirect]);
}
