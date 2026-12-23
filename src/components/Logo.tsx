import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { palette } from '../theme';

/** Veb `favicon.svg` ilə eyni loqo: mavi kvadrat + ağ "M" (rəng tintColor ilə verilir). */
export function Logo({ size = 48, inverted = false }: { size?: number; inverted?: boolean }) {
  const backgroundColor = inverted ? palette.white : palette.brand.blue;
  const tintColor = inverted ? palette.brand.blue : palette.white;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="mimedu.az loqosu"
      style={[styles.box, { width: size, height: size, borderRadius: size / 4, backgroundColor }]}
    >
      <Image source={require('../assets/logo-m.png')} fadeDuration={0} tintColor={tintColor} style={{ width: size, height: size }} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } });
