import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { verificationApi } from '../../api';
import { AppText, Button, Card, Chip, Input, StatusBadge, SwitchRow } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { InfoRows } from '../../components/InfoRows';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { SubjectSelect } from '../../components/SubjectSelect';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { TEACHER_DOCUMENT_OPTIONS } from '../../lib/constants';
import { deletePrivate, downloadPrivate, openFile } from '../../lib/files';
import { formatDateTime, formatPhone } from '../../lib/format';
import { openUrl } from '../../lib/openLink';
import { whatsappLink } from '../../lib/social';
import { toast } from '../../lib/toast';
import { layout, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AdminTeacherVerification } from '../../types';

const KEY = ['admin', 'verifications'];
const STATUS = {
  Pending: { tone: 'paid', label: 'Gözləyir' },
  Approved: { tone: 'free', label: 'Təsdiqlənib' },
  Rejected: { tone: 'danger', label: 'Rədd edilib' },
} as const;

const REASONS = [
  'Sənədin şəkli aydın oxunmur. Yenidən çəkib göndərin.',
  'Sənəddəki ad hesabdakı adla uyğun gəlmir. Soyadınız dəyişibsə, qeyddə yazın.',
  'Göndərilən sənəd müəllim ixtisasını təsdiq etmir.',
];

const CALL_CHECKS = [
  'Üzü göründü, ad-soyadı diplomdakı ilə eynidir',
  'Diplomun əslini kameraya göstərdi (şəkil və ya ekran yox)',
  'mygov tətbiqində öz təhsil məlumatını açıb göstərdi və ya məktəbdə işlədiyini təsdiqlədi',
  'Fənni üzrə bir sualı sərbəst cavablandırdı',
];

const norm = (text: string) => text.trim().toLocaleLowerCase('az').replace(/\s+/g, ' ');
const same = (a: string, b: string) => norm(a) === norm(b);

/** Müəllimlərin ixtisas sənədləri: baxış, təsdiq/rədd, video zəng qeydi və ikinci ixtisas. */
export function AdminVerificationsScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: verificationApi.adminList, staleTime: 0 });
  const items = query.data ?? [];

  function onUpdated(updated: AdminTeacherVerification) {
    client.setQueryData<AdminTeacherVerification[]>(KEY, list =>
      list?.map(item => (item.id === updated.id ? updated : item)),
    );
    client.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  }

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Gözləyən {items.filter(item => item.status === 'Pending').length} müraciət. Sənəddəki adı hesabdakı adla
        tutuşdurun. Qərardan sonra sənəd serverdən silinir.
      </AppText>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={items.length === 0}
        emptyTitle="Müraciət yoxdur"
        emptyText="Müəllim sənəd göndərəndə burada görünəcək."
        errorFallback="Müraciətlər yüklənmədi."
      >
        {items.map(item => (
          <VerificationCard
            key={item.id}
            item={item}
            duplicate={items.some(other => other.id !== item.id && same(other.fullName, item.fullName))}
            onUpdated={onUpdated}
          />
        ))}
      </QueryState>
    </FormScreen>
  );
}

function VerificationCard({
  item,
  duplicate,
  onUpdated,
}: {
  item: AdminTeacherVerification;
  duplicate: boolean;
  onUpdated: (item: AdminTeacherVerification) => void;
}) {
  const { app } = useAppTheme();
  const [document, setDocument] = useState<{ path: string; mime: string } | null>(null);
  const [ratio, setRatio] = useState(3 / 4);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(() => CALL_CHECKS.map(() => false));
  const [adding, setAdding] = useState(false);
  const [subject, setSubject] = useState('');
  const [busy, setBusy] = useState(false);
  const extra = item.subjects.slice(1);

  // Məxfi sənəd bağlananda və ekrandan çıxanda telefonun keşindən silinir.
  useEffect(() => (document ? () => deletePrivate(document.path) : undefined), [document]);

  async function openDocument() {
    setBusy(true);
    try {
      const file = await downloadPrivate(verificationApi.adminDocumentPath(item.id));
      setDocument(file);
      if (!file.mime.startsWith('image/')) await openFile(file);
    } catch (err) {
      toast(apiErrorMessage(err, 'Sənəd açılmadı.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<AdminTeacherVerification>, message: string) {
    setBusy(true);
    try {
      onUpdated(await action());
      setDocument(null);
      setRejecting(false);
      setAdding(false);
      setSubject('');
      setChecked(CALL_CHECKS.map(() => false));
      toast(message, 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Əməliyyat alınmadı.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.card}>
      <StatusBadge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</StatusBadge>
      <AppText variant="h3">{item.fullName}</AppText>
      <InfoRows
        rows={[
          ['E-poçt', item.accountEmail],
          ['Hesabdakı ad', same(item.accountName, item.fullName) ? item.accountName : `${item.accountName} (fərqlidir)`],
          ['Nömrə', item.phone ? formatPhone(item.phone) : 'yoxdur'],
          ['Fənn', item.subjects.join(', ')],
          ['Məktəb', item.school ?? 'Hələ işləmir'],
          ['Sənəd', TEACHER_DOCUMENT_OPTIONS.find(option => option.value === item.documentType)?.label ?? '—'],
          ...(item.note ? [['Qeyd', item.note] as [string, string]] : []),
          ['Göndərilib', formatDateTime(item.createdAt)],
          ...(item.decidedAt ? [['Qərar', formatDateTime(item.decidedAt)] as [string, string]] : []),
          ...(item.rejectionReason ? [['Səbəb', item.rejectionReason] as [string, string]] : []),
        ]}
      />
      {duplicate ? (
        <Notice
          tone="danger"
          text="Diqqət: bu ad-soyadla başqa hesab da müraciət edib. Eyni diplom iki nəfərə verilə bilər."
        />
      ) : null}

      {document ? (
        <>
          {document.mime.startsWith('image/') ? (
            <Image
              source={{ uri: `file://${document.path}` }}
              accessibilityLabel={`${item.fullName} — sənəd`}
              onLoad={event => {
                const { width, height } = event.nativeEvent.source;
                if (width && height) setRatio(width / height);
              }}
              style={[styles.image, { aspectRatio: ratio, borderColor: app.border }]}
            />
          ) : null}
          <View style={styles.row}>
            <Button size="sm" variant="secondary" onPress={() => openFile(document)}>
              Böyük aç
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setDocument(null)}>
              Sənədi bağla
            </Button>
          </View>
        </>
      ) : null}

      {item.status !== 'Rejected' ? (
        <View style={[styles.section, layout.dividerTop, { borderTopColor: app.borderLight }]}>
          <AppText variant="label" tone="heading">
            Müəllim qovluğu üçün video zəng
          </AppText>
          {item.videoCheckedAt ? (
            <>
              <StatusBadge tone="free">{`Zəng edilib: ${formatDateTime(item.videoCheckedAt)}`}</StatusBadge>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onPress={async () => {
                  if (await confirm('Zəng qeydi silinsin?', 'Müəllimin qovluğa girişi bağlanacaq.', 'Sil')) {
                    run(() => verificationApi.adminVideoCheck(item.id, false), 'Zəng qeydi silindi.');
                  }
                }}
              >
                Qeydi sil
              </Button>
            </>
          ) : (
            <>
              <AppText variant="small" tone="muted">
                Zəngdə bunları yoxlayıb işarələyin. Qeyd olunmayınca müəllim qovluğu ala bilmir.
              </AppText>
              {CALL_CHECKS.map((text, index) => (
                <SwitchRow
                  key={text}
                  label={text}
                  value={checked[index]}
                  onChange={value => setChecked(current => current.map((old, i) => (i === index ? value : old)))}
                />
              ))}
              <View style={styles.row}>
                {item.phone ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon="whatsapp"
                    onPress={() =>
                      openUrl(
                        whatsappLink(
                          item.phone!,
                          `Salam, ${item.fullName}! mimedu.az-dan yazırıq. Müəllim təsdiqi üçün sizinlə qısa video zəng etmək istəyirik. Diplomun əsli yanınızda olsun. Nə vaxt uyğundur?`,
                        ),
                      )
                    }
                  >
                    Yaz və zəng et
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  disabled={busy || checked.includes(false)}
                  onPress={() => run(() => verificationApi.adminVideoCheck(item.id, true), 'Video zəng qeyd olundu.')}
                >
                  Video zəng edildi
                </Button>
              </View>
            </>
          )}

          {extra.length > 0 ? (
            <View style={styles.row}>
              {extra.map(name => (
                <Chip
                  key={name}
                  onPress={async () => {
                    if (await confirm('Fənn silinsin?', name, 'Sil')) {
                      run(
                        () => verificationApi.adminSubjects(item.id, extra.filter(other => other !== name)),
                        'Fənn silindi.',
                      );
                    }
                  }}
                >
                  {`${name} ✕`}
                </Chip>
              ))}
            </View>
          ) : null}
          {adding ? (
            <>
              <SubjectSelect label="Diplomdakı ikinci ixtisas" value={subject} onChange={setSubject} />
              <View style={styles.row}>
                <Button
                  size="sm"
                  disabled={busy || !subject.trim()}
                  onPress={() =>
                    run(() => verificationApi.adminSubjects(item.id, [...extra, subject.trim()]), 'Fənn əlavə olundu.')
                  }
                >
                  Əlavə et
                </Button>
                <Button size="sm" variant="ghost" onPress={() => setAdding(false)}>
                  İmtina
                </Button>
              </View>
            </>
          ) : (
            <Button size="sm" variant="ghost" icon="plus" onPress={() => setAdding(true)}>
              İkinci ixtisas əlavə et
            </Button>
          )}
        </View>
      ) : null}

      {rejecting ? (
        <View style={styles.section}>
          {REASONS.map(text => (
            <AppText key={text} variant="small" tone="primary" accessibilityRole="button" onPress={() => setReason(text)} style={styles.reason}>
              {text}
            </AppText>
          ))}
          <Input
            label="Səbəb (müəllim bunu görəcək)"
            value={reason}
            maxLength={500}
            multiline
            onChangeText={setReason}
          />
          <View style={styles.row}>
            <Button
              size="sm"
              variant="danger"
              loading={busy}
              disabled={!reason.trim()}
              onPress={() =>
                run(
                  () => verificationApi.adminReject(item.id, reason.trim()),
                  item.status === 'Approved' ? 'Təsdiq ləğv edildi.' : 'Rədd edildi.',
                )
              }
            >
              {item.status === 'Approved' ? 'Təsdiqi ləğv et' : 'Rədd et'}
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setRejecting(false)}>
              İmtina
            </Button>
          </View>
        </View>
      ) : item.status !== 'Rejected' ? (
        <View style={styles.row}>
          {item.status === 'Pending' ? (
            <>
              <Button size="sm" variant="secondary" icon="file-eye-outline" loading={busy} onPress={openDocument}>
                Sənədə bax
              </Button>
              <Button
                size="sm"
                icon="check"
                disabled={busy}
                onPress={() => run(() => verificationApi.adminApprove(item.id), 'Müəllim təsdiqləndi.')}
              >
                Təsdiq et
              </Button>
            </>
          ) : null}
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onPress={() => {
              setReason('');
              setRejecting(true);
            }}
          >
            {item.status === 'Approved' ? 'Təsdiqi ləğv et' : 'Rədd et'}
          </Button>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  section: { gap: spacing.md, paddingTop: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  image: { width: '100%', borderRadius: radius.md, borderWidth: 1 },
  reason: { paddingVertical: 8 },
});
