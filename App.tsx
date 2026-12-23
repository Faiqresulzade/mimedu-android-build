import React, { useCallback, useEffect } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { PaperProvider } from 'react-native-paper';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { lightTheme, navigationTheme } from './src/theme';
import { queryClient, setupQueryManagers } from './src/lib/queryClient';
import { strings } from './src/lib/strings';
import { toast, toastConfig } from './src/lib/toast';
import { PhonePromptProvider } from './src/context/PhonePromptContext';
import { AuthProvider } from './src/context/AuthContext';
import { useAuth } from './src/hooks/useAuth';
import { linking } from './src/navigation/linking';
import { navigationRef } from './src/navigation/navigationRef';
import { RootNavigator } from './src/navigation/RootNavigator';
import { NetworkBanner } from './src/components/NetworkBanner';
import { SplashView } from './src/components/SplashView';

const paperSettings = {
  icon: (props: React.ComponentProps<typeof Icon>) => <Icon {...props} />,
};

function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor={lightTheme.app.primary} />
        <SplashView />
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={lightTheme.app.surface} />
      <NavigationContainer ref={navigationRef} theme={navigationTheme} linking={linking}>
        <PhonePromptProvider>
          <RootNavigator />
        </PhonePromptProvider>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  useEffect(() => setupQueryManagers(), []);

  // Refresh token rədd ediləndə: toast + login (qayıtdıqdan sonra cari ekrana dönmək mümkündür).
  const handleSessionExpired = useCallback(() => {
    toast(strings.auth.sessionExpired, 'error');
    if (navigationRef.isReady()) {
      navigationRef.navigate('Login', { message: strings.auth.sessionExpired });
    }
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider onSessionExpired={handleSessionExpired}>
            <PaperProvider theme={lightTheme} settings={paperSettings}>
              <BottomSheetModalProvider>
                <AppContent />
                <NetworkBanner />
                <Toast config={toastConfig} />
              </BottomSheetModalProvider>
            </PaperProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
