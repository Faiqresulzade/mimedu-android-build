import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextInput } from 'react-native';
import { MathText } from '../components/MathText';
import { AppText, Button, Input } from '../components/ui';
import {
  autoFormula,
  buildFormula,
  eraseFormula,
  MATH_SYMBOLS,
  SYMBOLS,
  TEMPLATES,
  toScript,
  typeScript,
  type FormulaTemplate,
  type ScriptKind,
} from '../lib/formula';
import { toast } from '../lib/toast';
import { fonts, radius, spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

interface ActiveField {
  id: string;
  value: string;
  set: (value: string) => void;
  selection: { start: number; end: number };
}

/**
 * İndeks/qüvvət düymələri (Word-dəki kimi: bas, yaz, yenidən bas), işarələr və düstur şablonları.
 * Sahədən çıxanda «H2O» özü «H₂O» olur; müəllim geri düzəldərsə, həmin yazı bir daha çevrilmir.
 */
export function useFormulaTools() {
  const { app } = useAppTheme();
  const active = useRef<ActiveField | null>(null);
  const skipped = useRef(new Map<string, Set<string>>());
  const [mode, setMode] = useState<ScriptKind | null>(null);
  const [math, setMath] = useState(false);
  const [template, setTemplate] = useState<{ item: FormulaTemplate; at: { start: number; end: number } } | null>(null);

  function convert(id: string, value: string) {
    if (!skipped.current.has(id)) skipped.current.set(id, new Set());
    return autoFormula(value, skipped.current.get(id));
  }

  /** `Input`-a verilir: dəyər, dəyişmə, fokus və kursor izlənməsi. */
  function bind(id: string, value: string, set: (value: string) => void) {
    if (active.current?.id === id) Object.assign(active.current, { value, set });
    return {
      value,
      onChangeText: (text: string) => {
        const erased = eraseFormula(value, text);
        const typed = mode && !erased ? typeScript(value, text, mode) : null;
        if (typed && !typed.keep) setMode(null);
        set(erased?.text ?? typed?.text ?? text);
      },
      autoCorrect: false,
      onFocus: () => {
        if (active.current?.id !== id) setMode(null);
        active.current = { id, value, set, selection: { start: value.length, end: value.length } };
      },
      onSelectionChange: (event: Parameters<NonNullable<React.ComponentProps<typeof TextInput>['onSelectionChange']>>[0]) => {
        if (active.current?.id === id) active.current.selection = event.nativeEvent.selection;
      },
      onBlur: () => {
        const next = convert(id, value);
        if (next !== value) set(next);
      },
    };
  }

  function replace(field: ActiveField, start: number, end: number, text: string) {
    field.set(field.value.slice(0, start) + text + field.value.slice(end));
    field.selection = { start: start + text.length, end: start + text.length };
  }

  function script(kind: ScriptKind) {
    const field = active.current;
    if (!field) return toast('Əvvəlcə yazdığınız sahəyə toxunun.');
    const { start, end } = field.selection;
    if (start === end) return setMode(mode === kind ? null : kind);
    const next = toScript(field.value.slice(start, end), kind);
    if (next === null) return toast('Yalnız rəqəm, + və − işarəsi indeks ola bilər.');
    replace(field, start, end, next);
  }

  function insert(symbol: string) {
    const field = active.current;
    if (!field) return toast('Əvvəlcə yazdığınız sahəyə toxunun.');
    replace(field, field.selection.start, field.selection.end, symbol);
  }

  function openTemplate(item: FormulaTemplate) {
    if (!active.current) return toast('Əvvəlcə yazdığınız sahəyə toxunun.');
    setTemplate({ item, at: active.current.selection });
  }

  function reset() {
    active.current = null;
    skipped.current.clear();
    setMode(null);
    setTemplate(null);
  }

  const key = (label: string, onPress: () => void, hint: string, on = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint}
      accessibilityState={{ selected: on }}
      style={({ pressed }) => [
        styles.key,
        on
          ? { borderColor: app.primary, backgroundColor: app.primary }
          : { borderColor: app.border, backgroundColor: pressed ? app.hoverBg : app.surface },
      ]}
    >
      <AppText style={[styles.keyText, { color: on ? app.surface : app.heading }]}>{label}</AppText>
    </Pressable>
  );

  const row = (children: React.ReactNode) => (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.barContent}
    >
      {children}
    </ScrollView>
  );
  const symbolKeys = (symbols: string[]) => symbols.map(symbol => key(symbol, () => insert(symbol), symbol));

  const toolbar = (
    <View style={[styles.panel, { backgroundColor: app.chipBg }]}>
      {row(
        <>
          {key('x₂', () => script('sub'), 'Aşağı indeks', mode === 'sub')}
          {key('x²', () => script('sup'), 'Yuxarı indeks', mode === 'sup')}
          {key('Riyaziyyat', () => setMath(!math), 'Riyaziyyat düsturları', math)}
          {symbolKeys(SYMBOLS)}
        </>,
      )}
      {math ? (
        <>
          {row(TEMPLATES.map(item => key(item.label, () => openTemplate(item), item.title, template?.item === item)))}
          {row(symbolKeys(MATH_SYMBOLS))}
        </>
      ) : null}
      {template ? (
        <TemplateForm
          key={template.item.title}
          template={template.item}
          onCancel={() => setTemplate(null)}
          onInsert={formula => {
            setTemplate(null);
            if (active.current) replace(active.current, template.at.start, template.at.end, formula);
          }}
        />
      ) : null}
    </View>
  );

  return { bind, convert, toolbar, reset };
}

function TemplateForm({
  template,
  onInsert,
  onCancel,
}: {
  template: FormulaTemplate;
  onInsert: (formula: string) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<string[]>(() => template.fields.map(() => ''));
  const formula = buildFormula(template, values);
  return (
    <View style={styles.template}>
      {template.fields.map((item, index) => (
        <Input
          key={item.label}
          label={item.label}
          autoFocus={index === 0}
          autoCapitalize="none"
          autoCorrect={false}
          value={values[index]}
          onChangeText={text => setValues(current => current.map((value, i) => (i === index ? text : value)))}
        />
      ))}
      {formula ? (
        <MathText text={formula} fontSize={18} />
      ) : (
        <AppText variant="caption" tone="faint">
          Məs. x^2+1 yazmaq olar
        </AppText>
      )}
      <View style={styles.actions}>
        <Button size="sm" disabled={!formula} onPress={() => formula && onInsert(formula)}>
          Yerləşdir
        </Button>
        <Button size="sm" variant="ghost" onPress={onCancel}>
          Bağla
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.md, padding: spacing.sm, gap: 6 },
  bar: { flexGrow: 0 },
  barContent: { gap: 6 },
  template: { gap: spacing.sm, paddingTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  key: {
    minWidth: 42,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  keyText: { fontFamily: fonts.semibold, fontSize: 16 },
});
