import React, { memo, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Clipboard from '@react-native-clipboard/clipboard';
import Share from 'react-native-share';
import { adminApi, notificationsApi } from '../../api';
import { AppText, Avatar, Button, Card, Input, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { WEB_ORIGIN } from '../../lib/constants';
import { toast } from '../../lib/toast';
import { formatDate, formatNumber } from '../../lib/format';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { confirm } from '../../lib/confirm';
import type { AccountType, AdminUser } from '../../types';

/** "Əliyeva" → "eliyeva" — Azərbaycan hərfləri olmadan yazılan axtarış da tapsın. */
const LATIN: Record<string, string> = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ğ: 'g', ş: 's', ç: 'c' };
const plain = (text: string) => text.toLocaleLowerCase('az').replace(/[əıöüğşç]/g, c => LATIN[c]).replace(/i̇/g, 'i');

const UserCard = memo(function UserCardView({ user }: { user: AdminUser }) {
  const { app } = useAppTheme();
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    try {
      await notificationsApi.sendMessage(user.id, text.trim());
      toast('Mesaj göndərildi.', 'success');
      setWriting(false);
      setText('');
    } catch (err) {
      toast(apiErrorMessage(err, 'Mesaj göndərilmədi.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  const client = useQueryClient();

  /** Müəllim ↔ şagird. Dəyişəndə istifadəçiyə bildiriş gedir. */
  async function changeType(accountType: AccountType) {
    setBusy(true);
    try {
      await adminApi.setAccountType(user.id, accountType);
      await client.invalidateQueries({ queryKey: ['admin', 'users'] });
      toast(accountType === 'Student' ? 'Şagird hesabı edildi.' : 'Müəllim hesabı edildi.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Hesab növü dəyişdirilmədi.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function askType(accountType: AccountType) {
    const toTeacher = accountType === 'Teacher';
    const ok = await confirm(
      toTeacher ? 'Müəllim hesabı edilsin?' : 'Şagird hesabı edilsin?',
      toTeacher
        ? `${user.fullName} üçün bütün müəllim bölmələri açılacaq.`
        : `${user.fullName} yalnız sınaqları və şagirdlərə açıq video/linkləri görəcək.`,
      toTeacher ? 'Müəllim et' : 'Şagird et',
      !toTeacher,
    );
    if (ok) await changeType(accountType);
  }

  /** Şifrəsini unudan istifadəçi üçün 24 saatlıq birdəfəlik link. */
  async function createLink() {
    setBusy(true);
    try {
      const { resetToken } = await adminApi.passwordReset(user.id);
      setLink(`${WEB_ORIGIN}/sifre-berpa#${resetToken}`);
    } catch (err) {
      toast(apiErrorMessage(err, 'Link yaradılmadı.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Avatar name={user.fullName} size="sm" />
        <View style={styles.flex}>
          <AppText variant="label" tone="heading">
            {user.fullName}
          </AppText>
          <AppText variant="caption" tone="muted" selectable>
            {user.email}
          </AppText>
        </View>
      </View>
      <View style={styles.row}>
        {user.roles.map(role => (
          <StatusBadge key={role} tone={role === 'Admin' ? 'paid' : role === 'Teacher' ? 'info' : 'neutral'}>
            {role === 'Admin' ? 'Admin' : role === 'Teacher' ? 'Müəllim' : user.isPupil ? 'Şagird' : 'Növü seçilməyib'}
          </StatusBadge>
        ))}
      </View>
      <AppText variant="caption" tone="faint">
        {user.subject ? `${user.subject} · ` : ''}
        {formatNumber(user.resourceCount)} resurs ({user.approvedResourceCount} təsdiqli) ·{' '}
        {formatNumber(user.totalDownloads)} endirmə · {user.enrollmentCount} təlim · {user.certificateCount} sertifikat ·
        qeydiyyat {formatDate(user.createdAt)}
      </AppText>
      {writing ? (
        <>
          <Input label="Mesaj" multiline maxLength={1000} value={text} onChangeText={setText} style={styles.area} />
          <View style={styles.row}>
            <Button size="sm" loading={busy} disabled={!text.trim()} onPress={send}>
              Göndər
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setWriting(false)}>
              İmtina
            </Button>
          </View>
        </>
      ) : (
        <View style={styles.row}>
          <Button size="sm" variant="secondary" onPress={() => setWriting(true)}>
            Mesaj yaz
          </Button>
          {!user.roles.includes('Admin') ? (
            <Button size="sm" variant="ghost" disabled={busy} onPress={createLink}>
              Şifrə linki
            </Button>
          ) : null}
          {!user.roles.includes('Admin') && !user.roles.includes('Teacher') ? (
            <Button size="sm" variant="ghost" disabled={busy} onPress={() => askType('Teacher')}>
              Müəllim et
            </Button>
          ) : null}
          {!user.roles.includes('Admin') && !user.isPupil ? (
            <Button size="sm" variant="ghost" disabled={busy} onPress={() => askType('Student')}>
              Şagird et
            </Button>
          ) : null}
        </View>
      )}
      {link ? (
        <View style={[styles.link, { backgroundColor: app.chipBg }]}>
          <AppText variant="small">
            Linki yalnız hesabın sahibinə göndərin. 24 saat işləyir və bir dəfə istifadə olunur.
          </AppText>
          <AppText variant="caption" selectable>
            {link}
          </AppText>
          <View style={styles.row}>
            <Button
              size="sm"
              onPress={() => {
                Clipboard.setString(link);
                toast('Link kopyalandı.');
              }}
            >
              Kopyala
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => Share.open({ message: link, failOnCancel: false }).catch(() => undefined)}
            >
              Göndər
            </Button>
          </View>
        </View>
      ) : null}
    </Card>
  );
});

export function AdminUsersScreen() {
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: ['admin', 'users'], queryFn: adminApi.users });
  const [search, setSearch] = useState('');

  const users = useMemo(() => {
    const term = plain(search.trim());
    const list = query.data ?? [];
    return term
      ? list.filter(u => {
          const haystack = plain(`${u.fullName} ${u.email}`);
          return term.split(/\s+/).every(word => haystack.includes(word));
        })
      : list;
  }, [query.data, search]);

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={users}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <UserCard user={item} />}
      ItemSeparatorComponent={Separator}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      ListHeaderComponent={
        <View style={styles.header}>
          <Input value={search} onChangeText={setSearch} placeholder="Ad və ya e-poçt ilə axtar…" accessibilityLabel="İstifadəçi axtar" />
          {query.data ? (
            <AppText variant="small" tone="muted">
              {users.length} / {query.data.length} istifadəçi
            </AppText>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          isEmpty
          emptyTitle="İstifadəçi tapılmadı"
          errorFallback="İstifadəçilər yüklənmədi."
        />
      }
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} colors={[app.primary]} />}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.sm, marginBottom: spacing.lg },
  card: { gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  area: { minHeight: 90, textAlignVertical: 'top' },
  link: { borderRadius: 12, padding: spacing.md, gap: spacing.sm },
  separator: { height: spacing.md },
});
