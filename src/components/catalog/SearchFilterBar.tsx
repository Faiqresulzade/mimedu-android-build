import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText, Input } from '../ui';
import { fonts, HIT_SIZE, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

interface SearchFilterBarProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  activeFilterCount: number;
  onOpenFilters: () => void;
}

/** Axtarış sahəsi (yazmağı bitirəndən 400 ms sonra tətbiq olunur) + filtr düyməsi. */
export function SearchFilterBar({
  search,
  onSearch,
  placeholder,
  activeFilterCount,
  onOpenFilters,
}: SearchFilterBarProps) {
  const { app } = useAppTheme();
  const [text, setText] = useState(search);

  useEffect(() => setText(search), [search]);

  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => onSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text, search, onSearch]);

  const active = activeFilterCount > 0;

  return (
    <View style={styles.row}>
      <View style={styles.search}>
        <Input
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          accessibilityLabel={placeholder}
          returnKeyType="search"
          onSubmitEditing={() => onSearch(text.trim())}
          autoCorrect={false}
        />
      </View>
      <Pressable
        onPress={onOpenFilters}
        accessibilityRole="button"
        accessibilityLabel={active ? `Filtrlər, ${activeFilterCount} aktiv` : 'Filtrlər'}
        style={[
          styles.filter,
          active
            ? { backgroundColor: app.primary, borderColor: app.primary }
            : { backgroundColor: app.surface, borderColor: app.border },
        ]}
      >
        <Icon name="tune-variant" size={20} color={active ? app.onPrimary : app.textSecondary} />
        {active ? (
          <AppText style={[styles.count, { color: app.onPrimary }]}>{activeFilterCount}</AppText>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  search: { flex: 1 },
  filter: {
    minWidth: HIT_SIZE + 4,
    height: HIT_SIZE + 4,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  count: { fontFamily: fonts.bold, fontSize: 13 },
});
