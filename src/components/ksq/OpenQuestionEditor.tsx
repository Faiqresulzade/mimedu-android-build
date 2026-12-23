import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { ksqApi, type UploadFile } from '../../api';
import { AppText, Button, Chip, Input } from '../ui';
import { apiErrorMessage } from '../../hooks/useApiError';
import { AI_MAX_IMAGES, useKsqQuota } from '../../hooks/useKsqQuota';
import { criteriaSum } from '../../lib/ksqAi';
import { pickImages, takePhoto } from '../../lib/pickImages';
import { palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { KsqOpenQuestion } from '../../types';
import { QuotaNote } from './QuotaNote';
import { StatusLines, type AiStatus } from './StatusLines';

interface OpenQuestionEditorProps {
  number: number;
  maxPoints: number;
  question: KsqOpenQuestion;
  onQuestion: (patch: Partial<KsqOpenQuestion>) => void;
}

/**
 * Açıq sualın meyarı: şəkillə (AI oxuyur) və ya əllə daxil edilir. Meyar varsa, yoxlamada AI
 * şagirdin cavabını ona görə ballayır.
 */
export function OpenQuestionEditor({
  number,
  maxPoints,
  question,
  onQuestion,
}: OpenQuestionEditorProps) {
  const { app } = useAppTheme();
  const { canUse, refresh } = useKsqQuota();
  const ready = question.meyar.trim().length > 0;
  const [mode, setMode] = useState<'photo' | 'manual'>(
    ready ? 'manual' : 'photo',
  );
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus>(null);
  const total = criteriaSum(question.meyar);
  const busy = Boolean(status?.busy);

  async function read(images: UploadFile[]) {
    if (!images.length) return;
    setStatus({ lines: [{ text: 'Meyar oxunur…' }], busy: true });
    try {
      const result = await ksqApi.aiCriteria(
        images.slice(0, AI_MAX_IMAGES),
        number,
        maxPoints,
      );
      const note = result.qeyd ? ` ${result.qeyd}` : '';
      const meyar = String(result.meyar ?? '').trim();
      if (!meyar) {
        setStatus({
          lines: [
            {
              text: `Şəkildə meyar tapılmadı. Daha aydın şəkil çəkin və ya əllə yazın.${note}`,
              warn: true,
            },
          ],
        });
        return;
      }
      const patch: Partial<KsqOpenQuestion> = { meyar };
      if (String(result.sual ?? '').trim())
        patch.sual = String(result.sual).trim();
      if (String(result.cavab ?? '').trim())
        patch.cavab = String(result.cavab).trim();
      onQuestion(patch);
      setMode('manual');
      setStatus({
        lines: [
          {
            text: `AI meyarı şəkildən oxudu. Mətni yoxlayın, sonra "Açarı yadda saxla" basın.${note}`,
          },
        ],
      });
    } catch (error) {
      setStatus({
        lines: [
          {
            text: apiErrorMessage(error, 'Şəkil oxunmadı, yenidən cəhd edin.'),
            warn: true,
          },
        ],
      });
    } finally {
      refresh();
    }
  }

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: app.chipBg, borderColor: app.borderLight },
      ]}
    >
      <Pressable
        onPress={() => setOpen(value => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.head}
      >
        <Icon
          name={open ? 'chevron-down' : 'chevron-right'}
          size={22}
          color={app.muted}
        />
        <AppText variant="small" style={styles.flex}>
          Sual {number}: meyar —{' '}
          <AppText
            variant="label"
            style={{ color: ready ? palette.live.text : palette.paid.text }}
          >
            {ready ? 'hazırdır, AI yoxlaya bilər' : 'daxil edilməyib'}
          </AppText>
        </AppText>
      </Pressable>

      {open ? (
        <>
          <View style={styles.row}>
            <Chip active={mode === 'photo'} onPress={() => setMode('photo')}>
              Şəkillə
            </Chip>
            <Chip active={mode === 'manual'} onPress={() => setMode('manual')}>
              Əllə yaz
            </Chip>
          </View>
          {mode === 'photo' ? (
            <>
              <AppText variant="small" tone="muted">
                Meyar cədvəlinin şəklini çəkin — AI oxuyub aşağıdakı xanalara
                yazacaq, siz yalnız yoxlayırsınız.
              </AppText>
              <View style={styles.row}>
                <Button
                  size="sm"
                  icon="camera"
                  disabled={busy || !canUse('criteria')}
                  onPress={async () => read(await takePhoto())}
                >
                  Şəkil çək
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon="image"
                  disabled={busy || !canUse('criteria')}
                  onPress={async () => read(await pickImages(AI_MAX_IMAGES))}
                >
                  Qalereya
                </Button>
              </View>
              <QuotaNote feature="criteria" />
            </>
          ) : null}
          <StatusLines status={status} />
          {mode === 'manual' || ready ? (
            <>
              <Input
                label="Meyar — hər bənd və onun balı"
                multiline
                maxLength={4000}
                value={question.meyar}
                onChangeText={meyar => onQuestion({ meyar })}
                placeholder={
                  'məs.\n1) Reaksiya tənliyini düzgün yazır — 6 bal\n2) Kütləni tapır və vahidi yazır — 4 bal'
                }
                style={styles.area}
              />
              {ready && total > 0 && Math.abs(total - maxPoints) > 0.01 ? (
                <AppText variant="small" style={{ color: palette.paid.text }}>
                  Meyardakı balların cəmi {total}, sualın maks. balı isə{' '}
                  {maxPoints}. Yoxlayın.
                </AppText>
              ) : null}
              <Input
                label="Sualın mətni (istəyə görə)"
                multiline
                maxLength={4000}
                value={question.sual}
                onChangeText={sual => onQuestion({ sual })}
                style={styles.area}
              />
              <Input
                label="Düzgün cavab / həll — yalnız müəllim üçün (boş qalsa, AI özü həll edir)"
                multiline
                maxLength={6000}
                value={question.cavab}
                onChangeText={cavab => onQuestion({ cavab })}
                style={styles.area}
              />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  area: { minHeight: 80, textAlignVertical: 'top' },
});
