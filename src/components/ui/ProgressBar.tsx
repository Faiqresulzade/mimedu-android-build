import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

export function ProgressBar({ value }: { value: number }) {
  const { app } = useAppTheme();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[styles.track, { backgroundColor: app.borderLight }]}
    >
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: app.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, width: '100%', overflow: 'hidden', borderRadius: radius.pill },
  fill: { height: '100%', borderRadius: radius.pill },
});
