import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { Card } from './Card';

/** Yüklənmə yeri tutucusu — yumşaq "nəfəs alma" animasiyası ilə. */
export function Skeleton({
  width = '100%',
  height = 14,
  rounded = radius.sm,
}: {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
}) {
  const { app } = useAppTheme();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{ width, height, borderRadius: rounded, backgroundColor: app.borderLight }, animated]}
    />
  );
}

/** Siyahı kartının skeleti — kart siyahılarında yüklənmə zamanı. */
export function CardSkeleton() {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Skeleton width={70} height={22} rounded={radius.pill} />
        <Skeleton width={60} height={22} rounded={radius.pill} />
      </View>
      <Skeleton width="85%" height={18} />
      <Skeleton width="55%" />
      <Skeleton width="100%" height={36} rounded={radius.pill} />
    </Card>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.list} accessibilityLabel="Yüklənir" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  list: { gap: spacing.md },
});
