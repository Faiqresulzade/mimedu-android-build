import React, { useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary, type ImagePickerResponse } from 'react-native-image-picker';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { verificationApi, type UploadFile } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, Select, SwitchRow } from '../../components/ui';
import { BecomeAuthorPrompt } from '../../components/BecomeAuthorPrompt';
import { FormScreen } from '../../components/FormScreen';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { SubjectSelect } from '../../components/SubjectSelect';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { PhonePromptContext } from '../../context/PhonePromptContext';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useAuth } from '../../hooks/useAuth';
import { TEACHER_DOCUMENT_OPTIONS } from '../../lib/constants';
import { formatDate } from '../../lib/format';
import { ensureCameraPermission } from '../../lib/permissions';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { TeacherDocumentType, TeacherVerification } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

const MAX_MB = 10;
/** Diplomdakı xırda yazı oxunsun deyə posterdən böyük saxlanılır. */
const IMAGE = { mediaType: 'photo', maxWidth: 2200, maxHeight: 2200, quality: 0.8 } as const;

export function TeacherVerificationScreen({ navigation }: RootStackScreenProps<'TeacherVerification'>) {
  const { canPublishResources } = useAuth();
  const query = useQuery({
    queryKey: queryKeys.verification,
    queryFn: verificationApi.mine,
    enabled: canPublishResources,
    staleTime: 0,
  });
  const current = query.data;

  if (!canPublishResources) {
    return (
      <FormScreen>
        <BecomeAuthorPrompt forVerification />
      </FormScreen>
    );
  }
  if (query.isLoading || query.error) {
    return (
      <FormScreen>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Məlumat yüklənmədi."
        />
      </FormScreen>
    );
  }

  if (current?.status === 'Approved') {
    return (
      <FormScreen>
        <Card style={styles.card}>
          <VerifiedBadge />
          <AppText>
            Təbrik edirik! Diplomunuz təsdiqləndi. Təsdiqlənmiş fənniniz: {current.subjects.join(', ')}.
          </AppText>
          <AppText>
            {current.videoCheckedAt
              ? 'Bu fənnin müəllim qovluğuna qoşula bilərsiniz.'
              : 'Müəllim qovluğuna qoşulmaq üçün sizinlə qısa video zəng edəcəyik. Diplomun əsli yanınızda olsun.'}
          </AppText>
          {current.videoCheckedAt ? (
            <Button variant="secondary" onPress={() => navigation.navigate('Main', { screen: 'Folders' })}>
              Müəllim qovluqları
            </Button>
          ) : null}
          <AppText variant="small" tone="muted">
            Təsdiq tarixi: {formatDate(current.decidedAt ?? current.createdAt)}
          </AppText>
        </Card>
      </FormScreen>
    );
  }
  if (current?.status === 'Pending') {
    return (
      <FormScreen>
        <Card style={styles.card}>
          <AppText variant="h3">Sənədiniz yoxlanılır</AppText>
          <AppText>
            {formatDate(current.createdAt)} tarixində göndərmisiniz. Sizinlə WhatsApp-da qısa video zəng edə bilərik:
            diplomun əsli yanınızda olsun. Nəticə bu səhifədə görünəcək.
          </AppText>
        </Card>
      </FormScreen>
    );
  }
  // Rədd edilibsə yalnız səhvi düzəltsin, hər şeyi yenidən yazmasın.
  return <VerificationForm previous={current ?? null} />;
}

function VerificationForm({ previous }: { previous: TeacherVerification | null }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const askPhone = useContext(PhonePromptContext);
  const [fullName, setFullName] = useState(previous?.fullName ?? user?.fullName ?? '');
  const [subject, setSubject] = useState(previous?.subject ?? '');
  const [school, setSchool] = useState(previous?.school ?? '');
  const [notWorking, setNotWorking] = useState(previous ? !previous.school : false);
  const [documentType, setDocumentType] = useState<TeacherDocumentType>(previous?.documentType ?? 'Diploma');
  const [note, setNote] = useState(previous?.note ?? '');
  const [file, setFile] = useState<(UploadFile & { size?: number | null }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => setError(null), [file]);

  function takeImage(result: ImagePickerResponse) {
    if (result.errorCode) return setError('Şəkil alınmadı. Yenidən cəhd edin.');
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setFile({
      uri: asset.uri,
      name: asset.fileName ?? 'sened.jpg',
      type: asset.type ?? 'image/jpeg',
      size: asset.fileSize,
    });
  }

  async function fromCamera() {
    if (await ensureCameraPermission()) takeImage(await launchCamera(IMAGE));
  }

  async function fromPdf() {
    try {
      const [result] = await pick({ type: [types.pdf] });
      setFile({ uri: result.uri, name: result.name ?? 'sened.pdf', type: 'application/pdf', size: result.size });
    } catch (err) {
      if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) return;
      setError('Fayl seçilmədi.');
    }
  }

  async function submit() {
    setError(null);
    if (fullName.trim().split(/\s+/).length < 2) return setError('Ad və soyadınızı tam yazın.');
    if (!subject.trim()) return setError('Fənni seçin.');
    if (!notWorking && !school.trim()) return setError('Məktəbin adını yazın və ya «Hələ işləmirəm» seçin.');
    if (!file) return setError('Sənədin şəklini və ya PDF faylını seçin.');
    if (file.size && file.size > MAX_MB * 1024 * 1024) return setError(`Sənəd ${MAX_MB} MB-dan böyük ola bilməz.`);
    if (!user?.phoneNumber && !(await askPhone())) return setError('Video zəng üçün əlaqə nömrəniz lazımdır.');

    setSubmitting(true);
    try {
      const saved = await verificationApi.submit({
        fullName: fullName.trim(),
        subject: subject.trim(),
        school: notWorking ? '' : school.trim(),
        note: note.trim(),
        documentType,
        file: { uri: file.uri, name: file.name, type: file.type },
      });
      toast('Sənəd yoxlamaya göndərildi.', 'success');
      client.setQueryData(queryKeys.verification, saved);
      client.invalidateQueries({ queryKey: queryKeys.folders });
    } catch (err) {
      setError(apiErrorMessage(err, 'Göndərmə alınmadı.'));
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Bir dəfə doldurulur. Təsdiqdən sonra öz fənninizin müəllim qovluğuna qoşula bilərsiniz (qovluq üçün qısa video
        zəng də olur). Ödənişli material satmaq üçün də bu təsdiq lazımdır.
      </AppText>
      {previous?.status === 'Rejected' ? (
        <Notice
          tone="danger"
          title="Müraciətiniz təsdiqlənmədi"
          text={`Səbəb: ${previous.rejectionReason ?? '—'}\nDüzəldib yenidən göndərə bilərsiniz.`}
        />
      ) : null}
      <Card style={styles.card}>
        <Input
          label="Ad və soyad (sənəddəki kimi)"
          value={fullName}
          maxLength={150}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        <SubjectSelect label="Fənn (diplomdakı ixtisas)" value={subject} onChange={setSubject} />
        <AppText variant="caption" tone="faint">
          İkinci ixtisasınız da varsa (məs. Kimya və Biologiya), onu aşağıda qeyddə yazın.
        </AppText>
        <Input
          label="İşlədiyiniz məktəb"
          value={notWorking ? '' : school}
          maxLength={200}
          editable={!notWorking}
          onChangeText={setSchool}
          placeholder={notWorking ? 'Hələ işləmirəm' : 'Məs. Bakı şəhəri, 5 nömrəli məktəb'}
        />
        <SwitchRow label="Hələ işləmirəm" value={notWorking} onChange={setNotWorking} />
        <Select label="Sənəd" value={documentType} options={TEACHER_DOCUMENT_OPTIONS} onChange={setDocumentType} />
        <View style={styles.file}>
          <AppText variant="label" tone="heading">
            Sənədin şəkli və ya PDF
          </AppText>
          <AppText variant="small" tone={file ? 'text' : 'faint'}>
            {file ? file.name : 'Telefonla çəkmək kifayətdir. Ad, soyad və ixtisas aydın oxunsun.'}
          </AppText>
          <View style={styles.row}>
            <Button size="sm" variant="secondary" icon="camera-outline" onPress={fromCamera}>
              Şəkil çək
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="image-outline"
              onPress={() => launchImageLibrary({ ...IMAGE, selectionLimit: 1 }).then(takeImage)}
            >
              Qalereya
            </Button>
            <Button size="sm" variant="secondary" icon="file-pdf-box" onPress={fromPdf}>
              PDF
            </Button>
          </View>
        </View>
        <Input
          label="Qeyd (istəyə bağlı)"
          value={note}
          maxLength={300}
          onChangeText={setNote}
          placeholder="Məs. diplomda əvvəlki soyadım: Əliyeva"
        />
        <Notice
          title="Sənədiniz məxfidir"
          text="Onu heç kim görmür, yalnız mimedu.az administratoru ixtisası yoxlamaq üçün baxır. Qərardan sonra sənəd serverdən silinir."
        />
        <ErrorNote message={error} />
        <Button fullWidth icon="send" loading={submitting} onPress={submit}>
          {submitting ? 'Göndərilir…' : 'Yoxlamaya göndər'}
        </Button>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  file: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
