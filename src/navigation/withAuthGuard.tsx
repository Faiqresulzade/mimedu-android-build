import React, { useEffect, useRef, type ComponentType } from 'react';
import { StackActions, useNavigation, useRoute } from '@react-navigation/native';
import { Spinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { strings } from '../lib/strings';
import { toast } from '../lib/toast';
import type { RedirectTarget } from './types';

interface GuardOptions {
  /** `Admin` — yalnız Admin rolu. Boşdursa sadəcə login tələb olunur. */
  role?: 'Admin';
  /** Login-ə yönləndirəndə göstəriləcək mətn (veb `ProtectedRoute message`). */
  message?: string;
}

/**
 * Veb-dəki `ProtectedRoute`-un qarşılığı: qonaq qorunan ekrana girəndə (deep link daxil)
 * ekran login ilə əvəz olunur, uğurlu girişdən sonra həmin ekrana qayıdılır.
 */
export function withAuthGuard<P extends object>(
  Screen: ComponentType<P>,
  { role, message = strings.auth.loginRequired }: GuardOptions = {},
) {
  function Guarded(props: P) {
    const { isAuthenticated, isAdmin, loading } = useAuth();
    const navigation = useNavigation();
    const route = useRoute();
    const handled = useRef(false);

    const roleOk = role !== 'Admin' || isAdmin;

    useEffect(() => {
      if (loading || handled.current) return;

      if (!isAuthenticated) {
        handled.current = true;
        toast(message);
        const redirect = { name: route.name, params: route.params } as RedirectTarget;
        navigation.dispatch(StackActions.replace('Login', { redirect, message }));
      } else if (!roleOk) {
        handled.current = true;
        toast('Bu bölmə yalnız adminlər üçündür.', 'error');
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.dispatch(StackActions.replace('Main', { screen: 'Profile' }));
      }
    }, [loading, isAuthenticated, roleOk, navigation, route]);

    if (loading || !isAuthenticated || !roleOk) return <Spinner />;
    return <Screen {...props} />;
  }

  Guarded.displayName = `withAuthGuard(${Screen.displayName ?? Screen.name})`;
  return Guarded;
}
