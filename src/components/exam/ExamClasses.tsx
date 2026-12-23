import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import Share from 'react-native-share';
import { examsApi } from '../../api';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { WEB_ORIGIN } from '../../lib/constants';
import { toast } from '../../lib/toast';
import { fonts, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ExamClass, SaveExamClassRequest } from '../../types';
import { AppText, Button, Card, ErrorNote, Input, SwitchRow } from '../ui';

const classUrl = (code: string) => `${WEB_ORIGIN}/sinif/${code}`;

interface Props {
  examId: string;
  examName: string;
  classes: ExamClass[];
  onChanged: () => Promise<unknown>;
}

/** Sınağı sinfə vermək: kod, link və açıq/bağlı vəziyyəti. Şagird linki brauzerdə açır. */
export function ExamClasses({ examId, examName, classes, onChanged }: Props) {
  const { app } = useAppTheme();
  const [name, setName] = useState('');
  const [showAnswers, setShowAnswers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    if (!name.trim()) return setError('Sinfin adını yazın, məsələn: 7b.');
    setBusy(true);
    setError(null);
    try {
      await examsApi.createClass(examId, { name: name.trim(), isOpen: true, showAnswers });
      setName('');
      await onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, 'Sinif əlavə olunmadı.'));
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      await onChanged();
    } catch (err) {
      toast(apiErrorMessage(err, message), 'error');
    } finally {
      setBusy(false);
    }
  }

  const update = (item: ExamClass, patch: Partial<SaveExamClassRequest>) =>
    run(
      () =>
        examsApi.updateClass(item.id, {
          name: item.name,
          isOpen: item.isOpen,
          showAnswers: item.showAnswers,
          ...patch,
        }),
      'Dəyişdirilmədi.',
    );

  async function remove(item: ExamClass) {
    const text = item.attemptCount
      ? `${item.attemptCount} şagirdin nəticəsi də silinəcək. Geri qaytarmaq olmur.`
      : 'Kod daha işləməyəcək.';
    if (await confirm(`«${item.name}» silinsin?`, text, 'Sil')) {
      await run(() => examsApi.removeClass(item.id), 'Silinmədi.');
    }
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">Sinfə ver</AppText>
      <AppText variant="small" tone="muted">
        Sinif əlavə edin, kodu və ya linki şagirdlərə göndərin. Şagird hesab açmır, yalnız adını yazır.
      </AppText>

      {classes.map(item => (
        <View key={item.id} style={[styles.item, { borderColor: app.border }]}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <AppText variant="label" tone="heading">
                {item.name}
              </AppText>
              <AppText variant="small" tone="muted">
                {item.attemptCount} şagird · {item.isOpen ? 'açıqdır' : 'bağlıdır'}
              </AppText>
            </View>
            <AppText selectable style={[styles.code, { color: app.primary }]}>
              {item.code}
            </AppText>
          </View>
          <AppText variant="small" tone="muted" selectable>
            {classUrl(item.code)}
          </AppText>
          <View style={styles.row}>
            <Button
              size="sm"
              icon="share-variant"
              onPress={() =>
                Share.open({
                  message: `${examName}\n${classUrl(item.code)}\nKod: ${item.code}`,
                  failOnCancel: false,
                }).catch(() => undefined)
              }
            >
              Göndər
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => {
                Clipboard.setString(classUrl(item.code));
                toast('Link kopyalandı.');
              }}
            >
              Kopyala
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onPress={() => update(item, { isOpen: !item.isOpen })}>
              {item.isOpen ? 'Sınağı bağla' : 'Yenidən aç'}
            </Button>
            <Button size="sm" variant="danger" disabled={busy} onPress={() => remove(item)}>
              Sil
            </Button>
          </View>
          <SwitchRow
            label="Bitirən şagird düzgün cavabları görsün"
            value={item.showAnswers}
            disabled={busy}
            onChange={value => update(item, { showAnswers: value })}
          />
        </View>
      ))}

      <Input label="Sinif və ya qrup" maxLength={60} value={name} onChangeText={setName} placeholder="7b" />
      <SwitchRow label="Bitirən şagird düzgün cavabları görsün" value={showAnswers} onChange={setShowAnswers} />
      <ErrorNote message={error} />
      <Button icon="plus" loading={busy} onPress={create}>
        Kod al
      </Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  item: { borderWidth: 1, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  code: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: 3 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
