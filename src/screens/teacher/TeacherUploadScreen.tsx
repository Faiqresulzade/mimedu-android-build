import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { useQueryClient } from '@tanstack/react-query';
import { resourcesApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, Select, SwitchRow } from '../../components/ui';
import { BecomeAuthorPrompt } from '../../components/BecomeAuthorPrompt';
import { SellerGate } from '../../components/SellerGate';
import { SubjectSelect } from '../../components/SubjectSelect';
import { FormScreen } from '../../components/FormScreen';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useSellerState } from '../../hooks/useSellerState';
import { MAX_UPLOAD_MB, RESOURCE_PRICE_MAX, RESOURCE_PRICE_MIN } from '../../lib/constants';
import { formatPrice } from '../../lib/format';
import { mimeFor } from '../../lib/files';
import { queryKeys } from '../../lib/queryKeys';
import { gradeSelect, parseDecimal, resourceTypeSelect } from '../../lib/selectOptions';
import { toast } from '../../lib/toast';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { FileResourceType, LinkResourceType, ResourceType } from '../../types';
import type { UploadFile } from '../../api/client';

interface PickedFile extends UploadFile {
  size: number | null;
}

const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'pptx'];

export function TeacherUploadScreen() {
  const { app } = useAppTheme();
  const { canPublishResources } = useAuth();
  const client = useQueryClient();

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [type, setType] = useState<ResourceType>('WorkSheet');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState('1');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [forStudents, setForStudents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Göndəriləndən sonra «Digər» sahəsi də bağlansın.
  const [formKey, setFormKey] = useState(0);
  const sellerState = useSellerState();

  const isLinkType = type === 'Video' || type === 'ExternalLink';
  // Video və xarici linklər yalnız pulsuzdur (backend 400).
  const canBePaid = !isLinkType;
  const needsVerification = isPaid && canBePaid && sellerState !== 'Approved' && sellerState !== 'loading';
  const maxPrice = RESOURCE_PRICE_MAX[type];

  function reset() {
    setName('');
    setSubject('');
    setFormKey(current => current + 1);
    setGrade(null);
    setType('WorkSheet');
    setIsPaid(false);
    setPrice('1');
    setFile(null);
    setExternalUrl('');
    setForStudents(false);
  }

  function changeType(next: ResourceType) {
    setType(next);
    setPrice(current => (parseDecimal(current) > RESOURCE_PRICE_MAX[next] ? String(RESOURCE_PRICE_MAX[next]) : current));
    if (next === 'Video' || next === 'ExternalLink') setIsPaid(false);
    // Oyun və linklər adətən şagird üçündür; videonu müəllim özü açır.
    setForStudents(next === 'ExternalLink');
  }

  async function chooseFile() {
    try {
      const [result] = await pick({ type: [types.pdf, types.docx, types.pptx] });
      const fileName = result.name ?? 'material';
      const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        setError('Yalnız .pdf, .docx və .pptx faylları qəbul olunur.');
        return;
      }
      setFile({ uri: result.uri, name: fileName, type: result.nativeType ?? mimeFor(fileName), size: result.size });
      setError(null);
    } catch (err) {
      if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) return;
      setError('Fayl seçilmədi.');
    }
  }

  async function submit() {
    setError(null);
    const priceValue = parseDecimal(price);

    if (needsVerification) {
      setError('Ödənişli satış üçün əvvəlcə müəllim təsdiqindən keçin və ya materialı pulsuz paylaşın.');
      return;
    }
    if (name.trim().length < 5) {
      setError('Resursun adı ən azı 5 simvol olsun.');
      return;
    }
    if (!subject.trim()) {
      setError('Fənni seçin. Siyahıda yoxdursa «Digər» seçib adını yazın.');
      return;
    }
    if (grade === null) {
      setError('Sinfi seçin.');
      return;
    }
    if (isPaid && canBePaid && !(priceValue >= RESOURCE_PRICE_MIN && priceValue <= maxPrice)) {
      setError(
        `Bu tip materialın qiyməti ${formatPrice(RESOURCE_PRICE_MIN)} ilə ${formatPrice(maxPrice)} arasında olmalıdır.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isLinkType) {
        const url = externalUrl.trim();
        if (!/^https?:\/\/.+/i.test(url)) {
          setError('Tam link yazın — http:// və ya https:// ilə başlamalıdır.');
          return;
        }
        await resourcesApi.uploadLink({
          name: name.trim(),
          subject: subject.trim(),
          grade,
          type: type as LinkResourceType,
          externalUrl: url,
          visibleToStudents: forStudents,
        });
      } else {
        if (!file) {
          setError('Yüklənəcək faylı seçin.');
          return;
        }
        if (file.size !== null && file.size > MAX_UPLOAD_MB * 1024 * 1024) {
          setError(`Fayl ölçüsü ${MAX_UPLOAD_MB} MB-dan çox ola bilməz.`);
          return;
        }
        await resourcesApi.upload({
          name: name.trim(),
          subject: subject.trim(),
          grade,
          type: type as FileResourceType,
          isPaid,
          price: isPaid ? priceValue : 0,
          file,
        });
      }
      toast('Resurs moderasiyaya göndərildi.', 'success');
      client.invalidateQueries({ queryKey: queryKeys.myResources });
      reset();
    } catch (err) {
      setError(apiErrorMessage(err, isLinkType ? 'Göndərmə alınmadı.' : 'Yükləmə alınmadı.'));
    } finally {
      setSubmitting(false);
    }
  }

  // Şagird hesabı `POST /resources`-dan 403 alır — forma əvəzinə təklif göstərilir.
  if (!canPublishResources) {
    return (
      <FormScreen>
        <BecomeAuthorPrompt />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Fayl (PDF, DOCX, PPTX — maksimum {MAX_UPLOAD_MB} MB) və ya video/xarici link yükləyin. Material
        moderasiyadan sonra Resurs Bankına düşür.
      </AppText>

      <Card style={styles.card}>
        <Input label="Resursun adı" value={name} onChangeText={setName} placeholder="Məs. KSQ-2, kimya, 7-ci sinif" />
        <SubjectSelect key={formKey} label="Fənn" value={subject} onChange={setSubject} />
        <Select<number | null> label="Sinif" value={grade} options={gradeSelect} placeholder="Sinfi seçin" onChange={setGrade} />
        <Select label="Tip" value={type} options={resourceTypeSelect} onChange={changeType} />

        {isLinkType ? (
          <Input
            label={type === 'Video' ? 'Video linki' : 'Material linki'}
            value={externalUrl}
            onChangeText={setExternalUrl}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={type === 'Video' ? 'https://www.youtube.com/watch?v=...' : 'https://wordwall.net/...'}
            hint={
              type === 'Video'
                ? 'YouTube və ya Vimeo linki. Videolar yalnız pulsuz paylaşılır.'
                : 'Wordwall, Canva, Drive və s. Xarici link yalnız pulsuz ola bilər.'
            }
          />
        ) : (
          <View style={styles.fileBox}>
            <AppText variant="label" style={{ color: app.textSecondary }}>
              Fayl
            </AppText>
            <View style={[styles.file, { borderColor: app.border }]}>
              <AppText variant="small" tone={file ? 'text' : 'faint'} style={styles.flex} numberOfLines={2}>
                {file
                  ? `${file.name}${file.size !== null ? ` · ${(file.size / 1024 / 1024).toFixed(1)} MB` : ''}`
                  : 'Fayl seçilməyib'}
              </AppText>
              <Button size="sm" variant="secondary" icon="paperclip" onPress={chooseFile}>
                {file ? 'Dəyiş' : 'Seç'}
              </Button>
            </View>
          </View>
        )}

        {isLinkType ? (
          <SwitchRow
            label="Şagirdlər də görsün"
            value={forStudents}
            onChange={setForStudents}
            hint="Söndürsəniz, şagird hesablarında görünməyəcək. Sonradan «Resurslarım» bölməsində dəyişə bilərsiniz."
          />
        ) : (
          <SwitchRow label="Ödənişli resurs" value={isPaid} onChange={setIsPaid} />
        )}
        {needsVerification ? <SellerGate state={sellerState} /> : null}
        {isPaid && canBePaid && !needsVerification ? (
          <Input
            label={`Qiymət (${formatPrice(RESOURCE_PRICE_MIN)} – ${formatPrice(maxPrice)})`}
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            hint={`Hər satışdan sizə ${formatPrice((parseDecimal(price) || 0) * 0.8)} (80%) hesablanır, ondan vergi tutulur. 20% platformaya gedir.`}
          />
        ) : null}

        <ErrorNote message={error} />

        <Button icon="send" loading={submitting} onPress={submit}>
          {submitting ? 'Göndərilir…' : 'Göndər'}
        </Button>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  fileBox: { gap: 6 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  flex: { flex: 1 },
});
