import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts, HIT_SIZE, palette } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { AppText } from './ui';
import { useAuth } from '../hooks/useAuth';
import { notificationsApi } from '../api';
import { queryKeys } from '../lib/queryKeys';

/** Header-dəki zəng ikonu — oxunmamış bildirişlərin sayı ilə. Qonaqda görünmür. */
export function NotificationsButton() {
  const { isAuthenticated } = useAuth();
  const { data: count = 0 } = useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: notificationsApi.unreadCount,
    enabled: isAuthenticated,
    staleTime: 30_000,
    refetchInterval: 2 * 60_000,
  });
  const navigation = useNavigation();
  const { app } = useAppTheme();
  const label = count > 0 ? `Bildirişlər, ${count} yeni` : 'Bildirişlər';

  if (!isAuthenticated) return null;

  return (
    <Pressable
      onPress={() => navigation.navigate('Notifications')}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
      hitSlop={4}
    >
      <Icon name="bell-outline" size={24} color={app.heading} />
      {count > 0 ? (
        <View style={styles.badge}>
          <AppText style={styles.badgeText} maxFontSizeMultiplier={1.2}>
            {count > 99 ? '99+' : String(count)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: HIT_SIZE, height: HIT_SIZE, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: palette.paid.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: palette.white },
});
