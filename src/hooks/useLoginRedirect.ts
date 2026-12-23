import { useCallback } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { strings } from '../lib/strings';
import { toast } from '../lib/toast';
import type { RedirectTarget } from '../navigation/types';

/**
 * Qonaq hesab tələb edən əməliyyata toxunanda: toast + login,
 * uğurlu girişdən sonra cari ekrana qayıdılır.
 */
export function useLoginRedirect() {
  const navigation = useNavigation();
  const route = useRoute();

  return useCallback(
    (message: string = strings.auth.loginRequired) => {
      toast(message);
      // Tab ekranından gəlirsə qayıdış üçün Main-in özü kifayətdir.
      const redirect =
        route.name in { Home: 1, Trainings: 1, Resources: 1, Folders: 1, Profile: 1 }
          ? undefined
          : ({ name: route.name, params: route.params } as RedirectTarget);
      navigation.navigate('Login', { redirect, message });
    },
    [navigation, route],
  );
}
