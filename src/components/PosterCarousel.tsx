import React, { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, FlatList, Image, Pressable, StyleSheet, View, type ViewToken } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { fileUrl } from '../api';
import { AppText, Card } from './ui';
import { formatPrice } from '../lib/format';
import { fonts, radius, spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Poster neçə millisaniyədən bir dəyişsin. */
const INTERVAL_MS = 4000;

export interface PosterSlide {
  id: string;
  name: string;
  /** 4:5 sahəni dolduran şəkil və ya üzlük. */
  poster: ReactNode;
  meta: string;
  price: number;
  cta: string;
  onPress: () => void;
}

/** Poster şəkli: karuselin 4:5 sahəsinə kəsilmədən yerləşir. */
export function PosterImage({ path }: { path: string }) {
  return <Image source={{ uri: fileUrl(path) }} resizeMode="contain" resizeMethod="resize" style={styles.image} />;
}

/** Ana səhifədəki posterlər: bir dənədirsə sabit durur, bir neçəsi varsa öz-özünə sürüşür. */
export function PosterCarousel({ label, items }: { label: string; items: PosterSlide[] }) {
  const { app } = useAppTheme();
  const focused = useIsFocused();
  const list = useRef<FlatList<PosterSlide>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const [still, setStill] = useState(false);
  const count = items.length;

  // Telefonunda hərəkəti azaldan istifadəçi üçün avtomatik sürüşmə yoxdur.
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (count < 2 || touched || still || !focused || !width) return;
    const timer = setTimeout(
      () => list.current?.scrollToOffset({ offset: ((index + 1) % count) * width, animated: true }),
      INTERVAL_MS,
    );
    return () => clearTimeout(timer);
  }, [count, focused, index, still, touched, width]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const first = viewableItems[0]?.index;
    if (typeof first === 'number') setIndex(first);
  }).current;

  const renderItem = useCallback(
    ({ item }: { item: PosterSlide }) => (
      <Pressable
        onPress={item.onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}. ${item.meta}. ${formatPrice(item.price)}`}
        style={[styles.slide, { width }]}
      >
        {item.poster}
        <AppText variant="label" tone="heading" numberOfLines={1} style={styles.name}>
          {item.name}
        </AppText>
        <AppText variant="small" tone="muted" numberOfLines={1}>
          {item.meta}
        </AppText>
        <View style={styles.footer}>
          <AppText variant="h3">{formatPrice(item.price)}</AppText>
          <View style={[styles.cta, { backgroundColor: app.primary }]}>
            <AppText style={[styles.ctaText, { color: app.onPrimary }]}>{item.cta}</AppText>
          </View>
        </View>
      </Pressable>
    ),
    [app, width],
  );

  if (!count) return null;

  return (
    <View accessibilityLabel={label}>
      <Card padded={false} style={styles.card}>
        <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
          {width ? (
            <FlatList
              ref={list}
              data={items}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => item.id}
              renderItem={renderItem}
              extraData={width}
              onScrollBeginDrag={() => setTouched(true)}
              onScrollEndDrag={() => setTouched(false)}
              onViewableItemsChanged={onViewable}
              viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
              getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
            />
          ) : (
            <View style={styles.placeholder} />
          )}
        </View>
      </Card>
      {count > 1 ? (
        <View style={styles.dots}>
          {items.map((item, position) => (
            <View
              key={item.id}
              style={[
                styles.dot,
                { backgroundColor: position === index ? app.primary : app.border },
                position === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  slide: { padding: spacing.md },
  image: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.md },
  placeholder: { width: '100%', aspectRatio: 0.65 },
  name: { marginTop: spacing.md },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  cta: { borderRadius: radius.pill, paddingHorizontal: 24, paddingVertical: 10 },
  ctaText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
});
