import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Clipboard from '@react-native-clipboard/clipboard';
import { foldersApi } from '../../api';
import { AppText, Button, Card, Input, StatusBadge } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { PhoneLink } from '../../components/PhoneLink';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { formatDate, formatDateTime } from '../../lib/format';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { FolderEligibility, FolderMember } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

const eligibilityLabels: Record<FolderEligibility, string> = {
  Ok: 'Yoxlanılıb',
  NotSubmitted: 'Diplom göndərməyib',
  Pending: 'Diplomu gözləyir',
  Rejected: 'Diplomu rədd edilib',
  WrongSubject: 'Başqa fənn müəllimidir',
  VideoCallNeeded: 'Video zəng qalıb',
};

/** Yoxlanılmayan üzvün saytda girişi bağlıdır. */
function Eligibility({ value }: { value: FolderEligibility }) {
  return <StatusBadge tone={value === 'Ok' ? 'free' : 'danger'}>{eligibilityLabels[value]}</StatusBadge>;
}

/** Admin: qovluğun üzvləri, səbətində olanlar və əl ilə giriş vermə. */
export function AdminFolderMembersScreen({ navigation, route }: RootStackScreenProps<'AdminFolderMembers'>) {
  const { id } = route.params;
  const key = ['admin', 'folder-members', id];
  const client = useQueryClient();
  const folders = useQuery({ queryKey: ['admin', 'folders'], queryFn: foldersApi.all });
  const folder = folders.data?.find(item => item.id === id);
  const query = useQuery({ queryKey: key, queryFn: () => foldersApi.members(id), staleTime: 0 });
  const data = query.data;
  const [email, setEmail] = useState('');
  const [days, setDays] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dayText = days ?? String(folder?.durationDays ?? 30);

  useEffect(() => {
    if (folder) navigation.setOptions({ title: folder.name });
  }, [folder, navigation]);

  async function grant() {
    setBusy(true);
    try {
      client.setQueryData(key, await foldersApi.grant(id, email.trim(), Number(dayText) || 0));
      client.invalidateQueries({ queryKey: ['admin', 'folders'] });
      setEmail('');
      toast('Giriş verildi.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Giriş verilmədi.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function remove(member: FolderMember) {
    const ok = await confirm(
      `${member.fullName} qovluqdan çıxarılsın?`,
      'Google Drive-dan da ayrıca çıxarmalısınız.',
      'Çıxar',
    );
    if (!ok) return;
    try {
      await foldersApi.removeMember(id, member.membershipId);
      client.invalidateQueries({ queryKey: key });
      client.invalidateQueries({ queryKey: ['admin', 'folders'] });
      toast('Üzv çıxarıldı.');
    } catch (err) {
      toast(apiErrorMessage(err, 'Çıxarılmadı.'), 'error');
    }
  }

  const activeEmails = (data?.members ?? []).flatMap(m =>
    m.isActive && m.eligibility === 'Ok' && m.driveEmail ? [m.driveEmail] : [],
  );

  return (
    <FormScreen>
      <Card style={styles.card}>
        <AppText variant="h3">Əl ilə giriş ver</AppText>
        <AppText variant="small" tone="muted">
          Giriş yalnız diplomu və video zəngi yoxlanılmış {folder?.subject ?? ''} müəlliminə verilir.
        </AppText>
        <Input
          label="Müəllimin saytdakı e-poçtu"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />
        <Input label="Gün" keyboardType="number-pad" value={dayText} onChangeText={setDays} />
        <Button loading={busy} disabled={!email.trim()} onPress={grant}>
          Giriş ver
        </Button>
      </Card>

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        errorFallback="Üzvlər yüklənmədi."
      >
        <AppText variant="h3">Üzvlər ({data?.members.length ?? 0})</AppText>
        {activeEmails.length > 0 ? (
          <Button
            size="sm"
            variant="secondary"
            icon="content-copy"
            onPress={() => {
              Clipboard.setString(activeEmails.join(', '));
              toast('E-poçtlar kopyalandı — Drive-da «Paylaş»a yapışdırın.');
            }}
          >
            Aktivlərin Gmail-ini kopyala
          </Button>
        ) : null}
        {data?.members.length === 0 ? (
          <AppText variant="small" tone="muted">
            Hələ üzv yoxdur.
          </AppText>
        ) : null}
        {data?.members.map(member => (
          <Card key={member.membershipId} style={styles.card}>
            <AppText variant="label" tone="heading">
              {member.fullName || 'Adsız istifadəçi'}
            </AppText>
            <View style={styles.row}>
              <StatusBadge tone={member.isActive ? 'free' : 'danger'}>
                {member.isActive ? `${formatDate(member.expiresAt)}-dək` : 'Bitib — Drive-dan çıxarın'}
              </StatusBadge>
              <Eligibility value={member.eligibility} />
            </View>
            <PhoneLink phone={member.phone} />
            <AppText variant="small" tone="muted" selectable>
              {member.driveEmail ? `Gmail: ${member.driveEmail}` : 'Gmail-ini hələ yazmayıb'} · Saytda: {member.email ?? '—'}
            </AppText>
            <Button size="sm" variant="ghost" onPress={() => remove(member)}>
              Çıxar
            </Button>
          </Card>
        ))}

        {data?.inCarts.length ? <AppText variant="h3">Səbətində olanlar ({data.inCarts.length})</AppText> : null}
        {data?.inCarts.map(item => (
          <Card key={item.userId} style={styles.card}>
            <AppText variant="label" tone="heading">
              {item.fullName || 'Adsız istifadəçi'}
            </AppText>
            <Eligibility value={item.eligibility} />
            <PhoneLink phone={item.phone} />
            <AppText variant="small" tone="muted">
              {item.email ?? 'e-poçt yoxdur'} · {formatDateTime(item.addedAt)}
            </AppText>
            {item.email ? (
              <Button size="sm" variant="ghost" onPress={() => setEmail(item.email!)}>
                Giriş formasına yaz
              </Button>
            ) : null}
          </Card>
        ))}
      </QueryState>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
