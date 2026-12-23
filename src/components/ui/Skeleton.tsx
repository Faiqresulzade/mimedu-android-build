import React, { useEffect } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { Card } from './Card';

/** Bütün skeletlər bir animasiyanı paylaşır — ekranda neçə dənə olsa da yük artmır. */
const pulse = new Animated.Value(0.55);
let pulseUsers = 0;
let pulseLoop: Animated.CompositeAnimation | null = null;

function usePulse() {
  useEffect(() => {
    if (pulseUsers++ === 0) {
      pulse.setValue(0.55);
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0.55, duration: 750, useNativeDriver: true }),
        ]),
      );
      pulseLoop.start();
    }
    return () => {
      if (--pulseUsers === 0) pulseLoop?.stop();
    };
  }, []);
  return pulse;
}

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
  const opacity = usePulse();

  return (
    <Animated.View
      style={{ width, height, borderRadius: rounded, backgroundColor: app.borderLight, opacity }}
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
