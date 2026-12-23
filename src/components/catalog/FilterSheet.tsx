import React, { forwardRef, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Chip } from '../ui';
import { upperAz } from '../../lib/format';
import { fonts, spacing } from '../../theme';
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

interface FilterSheetProps {
  groups: FilterGroup<any>[];
  onClear: () => void;
  /** Məs. "Riyaziyyat · bütün siniflər · 12 resurs" */
  summary?: string;
}

/** Siyahı filtrləri — alt pəncərədə çip qrupları (fənn, sinif, tip, qiymət). */
export const FilterSheet = forwardRef<BottomSheetModal, FilterSheetProps>(function FilterSheetView(
  { groups, onClear, summary },
  ref,
) {
  const { app } = useAppTheme();
  const insets = useSafeAreaInsets();

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={['70%']}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: app.surface }}
      handleIndicatorStyle={{ backgroundColor: app.border }}
      accessible={false}
    >
      <BottomSheetScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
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
            <AppText variant="small" style={[styles.summary, { color: app.textSecondary }]}>
              {summary}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button variant="secondary" onPress={onClear}>
              Filtri təmizlə
            </Button>
            <Button
              onPress={() => (ref as React.RefObject<BottomSheetModal | null>)?.current?.dismiss()}
            >
              Nəticələrə bax
            </Button>
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  group: { gap: spacing.md },
  groupTitle: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { borderTopWidth: 1, paddingTop: spacing.lg, gap: spacing.md },
  summary: { fontFamily: fonts.medium },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
