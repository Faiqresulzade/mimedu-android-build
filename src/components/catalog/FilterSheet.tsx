import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Chip } from '../ui';
import { upperAz } from '../../lib/format';
import { fonts, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

export interface FilterOption<T> {
  value: T;
  label: string;
}

export interface FilterGroup<T = unknown> {
  key: string;
  title: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export interface FilterSheetRef {
  present: () => void;
  dismiss: () => void;
}

interface FilterSheetProps {
  groups: FilterGroup<any>[];
  onClear: () => void;
  /** Məs. "Riyaziyyat · bütün siniflər · 12 resurs" */
  summary?: string;
}

/** Siyahı filtrləri — alt pəncərədə çip qrupları (fənn, sinif, tip, qiymət). */
export const FilterSheet = forwardRef<FilterSheetRef, FilterSheetProps>(
  function FilterSheetView({ groups, onClear, summary }, ref) {
    const { app } = useAppTheme();
    const insets = useSafeAreaInsets();

    const sheetHeight = Math.round(useWindowDimensions().height * 0.7);
    const [open, setOpen] = useState(false);
    /** 0 — açıqdır, 1 — tam aşağıdadır. */
    const offset = useRef(new Animated.Value(1)).current;

    const present = useCallback(() => {
      offset.setValue(1);
      setOpen(true);
    }, [offset]);

    const slideIn = useCallback(() => {
      Animated.timing(offset, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }, [offset]);

    const dismiss = useCallback(() => {
      Animated.timing(offset, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setOpen(false);
      });
    }, [offset]);

    useImperativeHandle(ref, () => ({ present, dismiss }), [present, dismiss]);

    // Tutacaqdan aşağı çəkəndə bağlanır.
    const pan = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onPanResponderMove: (_, { dy }) =>
            offset.setValue(Math.min(1, Math.max(0, dy / sheetHeight))),
          onPanResponderRelease: (_, { dy, vy }) =>
            dy > sheetHeight / 4 || vy > 0.8 ? dismiss() : slideIn(),
          onPanResponderTerminate: slideIn,
        }),
      [dismiss, offset, sheetHeight, slideIn],
    );

    return (
      <Modal
        visible={open}
        transparent
        animationType="none"
        statusBarTranslucent
        onShow={slideIn}
        onRequestClose={dismiss}
      >
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: offset.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0],
              }),
            },
          ]}
        >
          <Pressable
            style={styles.fill}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel="Filtrləri bağla"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: app.surface,
              transform: [
                { translateY: Animated.multiply(offset, sheetHeight) },
              ],
            },
          ]}
        >
          <View style={styles.handleArea} {...pan.panHandlers}>
            <View style={[styles.handle, { backgroundColor: app.border }]} />
          </View>
          <ScrollView
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + spacing.xl },
            ]}
          >
            <AppText variant="h3" accessibilityRole="header">
              Filtrlər
            </AppText>
            {groups.map(group => (
              <View key={group.key} style={styles.group}>
                <AppText style={[styles.groupTitle, { color: app.faint }]}>
                  {upperAz(group.title)}
                </AppText>
                <View style={styles.chips}>
                  {group.options.map(option => (
                    <Chip
                      key={String(option.value)}
                      active={group.value === option.value}
                      onPress={() => group.onChange(option.value)}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </View>
              </View>
            ))}
            <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
              {summary ? (
                <AppText
                  variant="small"
                  style={[styles.summary, { color: app.textSecondary }]}
                >
                  {summary}
                </AppText>
              ) : null}
              <View style={styles.actions}>
                <Button variant="secondary" onPress={onClear}>
                  Filtri təmizlə
                </Button>
                <Button onPress={dismiss}>Nəticələrə bax</Button>
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingVertical: spacing.md },
  handle: { width: 36, height: 4, borderRadius: 2 },
  content: { padding: spacing.lg, gap: spacing.xl },
  group: { gap: spacing.md },
  groupTitle: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { borderTopWidth: 1, paddingTop: spacing.lg, gap: spacing.md },
  summary: { fontFamily: fonts.medium },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
