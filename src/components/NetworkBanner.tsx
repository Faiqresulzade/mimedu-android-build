import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts, palette } from '../theme';
import { strings } from '../lib/strings';
import { useServerStatus } from '../store/serverStatus';
import { AppText } from './ui';

/**
 * Ekranın yuxarısında: şəbəkə yoxdursa "offline" zolağı,
 * server soyuq başlanğıcdadırsa "Server oyanır..." zolağı.
 */
export function NetworkBanner() {
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  const waking = useServerStatus(state => state.slowRequests > 0);

  const offline = isConnected === false;
  if (!offline && !waking) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.bar,
        { paddingTop: insets.top + 6 },
        offline ? styles.offline : styles.waking,
      ]}
    >
      {offline ? (
        <Icon name="wifi-off" size={16} color={palette.danger.text} />
      ) : (
        <ActivityIndicator size="small" color={palette.online.text} />
      )}
      <AppText style={[styles.text, { color: offline ? palette.danger.text : palette.online.text }]}>
        {offline ? strings.network.offline : strings.network.serverWaking}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  offline: { backgroundColor: palette.danger.bg },
  waking: { backgroundColor: palette.online.bg },
  text: { flex: 1, fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
});
