import React, { useCallback, useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { blogApi, foldersApi, statsApi, trainingsApi } from '../../api';
import { AppText, Button, Card, Skeleton, StatCard, StatusBadge } from '../../components/ui';
import { FolderCover } from '../../components/folders/FolderCover';
import { InstagramBand } from '../../components/InstagramBand';
import { PosterCarousel, PosterImage } from '../../components/PosterCarousel';
import { Testimonials } from '../../components/Testimonials';
import { CertificateCheck } from '../../components/CertificateCheck';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAuth } from '../../hooks/useAuth';
import { WEB_ORIGIN } from '../../lib/constants';
import { formatNumber } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { openUrl } from '../../lib/openLink';
import { WHATSAPP_URL } from '../../lib/social';
import { faqItems, homeSections } from '../../lib/staticContent';
import { isTrainingOver, trainingCountdown, trainingDateLabel } from '../../lib/trainingDates';
import { trainingDuration } from '../../lib/trainingDuration';
import { layout, fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { MainTabScreenProps } from '../../navigation/types';

/** Blog kartlarının üst zolağı (vebdəki qradiyentlərin əsas rəngi). */
const covers = [palette.brand.blue, palette.live.text, palette.video.text];

export function HomeScreen(props: MainTabScreenProps<'Home'>) {
  const { isPupil } = useAuth();
  return isPupil ? <PupilHome {...props} /> : <TeacherHome {...props} />;
}

/** Şagird hesabının ana səhifəsi — müəllim bölmələri olmadan. */
function PupilHome({ navigation }: MainTabScreenProps<'Home'>) {
  const { app } = useAppTheme();
  const { user } = useAuth();
  const cards = [
    {
      title: 'Sınaqlar',
      text: 'Müəllimlərin hazırladığı vaxt limitli sınaqları işlə, nəticəni dərhal gör.',
      icon: 'clipboard-text-outline',
      onPress: () => navigation.navigate('PupilExams'),
    },
    {
      title: 'Sinif kodum var',
      text: 'Müəllimin kod veribsə, buradan aç.',
      icon: 'account-group-outline',
      onPress: () => openUrl(`${WEB_ORIGIN}/sinif`),
    },
    {
      title: 'Video və oyunlar',
      text: 'Müəllimlərin şagirdlərə açdığı video izahlar, oyunlar və faydalı linklər.',
      icon: 'bookshelf',
      onPress: () => navigation.navigate('Resources'),
    },
  ];
  return (
    <ScreenScroll contentStyle={styles.section}>
      <AppText variant="h1">Salam, {user?.fullName.split(' ')[0]}!</AppText>
      <AppText>Bu gün nədən başlayaq?</AppText>
      {cards.map(card => (
        <Card
          key={card.title}
          onPress={card.onPress}
          accessibilityLabel={`${card.title}. ${card.text}`}
          style={styles.sectionCard}
        >
          <Icon name={card.icon} size={26} color={app.primary} />
          <View style={styles.flex}>
            <AppText variant="h3">{card.title}</AppText>
            <AppText variant="small" tone="muted">
              {card.text}
            </AppText>
          </View>
          <Icon name="chevron-right" size={22} color={app.faint} />
        </Card>
      ))}
    </ScreenScroll>
  );
}

function TeacherHome({ navigation }: MainTabScreenProps<'Home'>) {
  const { app } = useAppTheme();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Yalnız bazadakı real rəqəmlər.
  const statsQuery = useQuery({ queryKey: queryKeys.stats, queryFn: statsApi.get });
  const stats = statsQuery.data;
  const trainings = useQuery({ queryKey: queryKeys.trainings, queryFn: trainingsApi.list });
  const folders = useQuery({ queryKey: queryKeys.folders, queryFn: foldersApi.list });
  const blog = useQuery({ queryKey: queryKeys.blog, queryFn: blogApi.list });

  // Aktiv, bitməmiş, posteri olan ən yeni 5 təlim.
  const latest = (trainings.data ?? [])
    .filter(item => !item.isArchived && item.posterUrl && !isTrainingOver(item))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const refresh = useCallback(
    () => Promise.all([statsQuery.refetch(), trainings.refetch(), folders.refetch(), blog.refetch()]),
    [statsQuery, trainings, folders, blog],
  );

  const sectionTargets: Record<string, () => void> = {
    '/telimler': () => navigation.navigate('Trainings'),
    '/resurslar': () => navigation.navigate('Resources'),
    '/promptlar': () => navigation.navigate('Prompts'),
    '/qovluqlar': () => navigation.navigate('Folders'),
    '/sinaqlar': () => navigation.navigate('Exams'),
    '/panel/ksq-yoxlama': () => navigation.navigate('Ksq'),
  };

  function toggleFaq(index: number) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenFaq(current => (current === index ? null : index));
  }

  const stat = (value: number | undefined) => (stats && value !== undefined ? formatNumber(value) : '—');

  return (
    <ScreenScroll onRefresh={refresh} contentStyle={styles.content}>
      <PosterCarousel
        label="Yeni təlimlər"
        items={latest.map(training => ({
          id: training.id,
          name: training.name,
          poster: <PosterImage path={training.posterUrl!} />,
          meta: [trainingDateLabel(training) ?? trainingDuration(training), trainingCountdown(training)]
            .filter(Boolean)
            .join(' · '),
          price: training.price,
          cta: 'Ətraflı',
          onPress: () => navigation.navigate('TrainingDetail', { id: training.id }),
        }))}
      />

      {/* Hero */}
      <View style={styles.hero}>
        <AppText style={[styles.eyebrow, { color: app.primary }]}>MÜƏLLİMLƏR ÜÇÜN PLATFORMA</AppText>
        <AppText variant="h1" style={styles.heroTitle}>
          Öyrən, materialını hazırla, paylaş və qazan.
        </AppText>
        <AppText>
          mimedu.az müəllimlərin təlim keçdiyi, öz dərs materiallarını yüklədiyi və digər müəllimlərin
          hazırladığı resursları tapdığı yerdir. Hər təlimin sonunda koda görə yoxlanılan sertifikat
          verilir.
        </AppText>
        <View style={styles.row}>
          <Button onPress={() => navigation.navigate('Trainings')}>Təlimlərə bax</Button>
          <Button variant="secondary" onPress={() => navigation.navigate('Resources')}>
            Resurs Bankı
          </Button>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.row}>
          {/* Az olanda rəqəm göstərilmir (saytdakı kimi); 20-yə çatanda özü qayıdır. */}
          {(stats?.resourceCount ?? 0) >= 20 ? (
            <StatCard label="Hazır resurs" value={stat(stats?.resourceCount)} />
          ) : null}
          <StatCard label="Qeydiyyatlı müəllim" value={stat(stats?.teacherCount)} />
        </View>
        <View style={styles.row}>
          <StatCard label="Aktiv təlim" value={stat(stats?.trainingCount)} />
          <StatCard label="Müəllim qovluğu" value={stat(stats?.folderCount)} />
        </View>
      </View>

      {(folders.data?.length ?? 0) > 0 ? (
        <View style={styles.section}>
          <AppText variant="h2" accessibilityRole="header">
            Müəllim qovluqları
          </AppText>
          <AppText variant="small" tone="muted">
            Fənniniz üzrə dərsə hazır materiallar bir yerdə: plan, icmal, slayd və qiymətləndirmə nümunələri.
          </AppText>
          <PosterCarousel
            label="Müəllim qovluqları"
            items={folders.data!.map(folder => ({
              id: folder.id,
              name: folder.name,
              poster: folder.posterUrl ? <PosterImage path={folder.posterUrl} /> : <FolderCover folder={folder} />,
              meta: `${folder.subject} · ${folder.durationDays} günlük giriş`,
              price: folder.price,
              cta: folder.hasAccess ? 'Aç' : 'Ətraflı',
              onPress: () => navigation.navigate('FolderDetail', { id: folder.id }),
            }))}
          />
        </View>
      ) : null}

      {/* Bölmələr */}
      <View style={styles.section}>
        <AppText variant="h2" accessibilityRole="header">
          Tətbiqdə nə var
        </AppText>
        {homeSections.map(section => (
          <Card
            key={section.to}
            onPress={sectionTargets[section.to]}
            accessibilityLabel={`${section.title}. ${section.text}`}
            style={styles.sectionCard}
          >
            <Icon name={section.icon} size={26} color={app.primary} />
            <View style={styles.flex}>
              <AppText variant="h3">{section.title}</AppText>
              <AppText variant="small" tone="muted">
                {section.text}
              </AppText>
            </View>
            <Icon name="chevron-right" size={22} color={app.faint} />
          </Card>
        ))}
      </View>

      <Testimonials />

      {/* Sertifikat yoxlama */}
      <Card style={styles.section}>
        <AppText variant="h2" accessibilityRole="header">
          Sertifikat yoxlama
        </AppText>
        <AppText variant="small" tone="muted">
          Sertifikatın aşağı sağ küncündəki kodu daxil edin. Yoxlama üçün hesab lazım deyil — məktəb
          rəhbərliyi də istifadə edə bilər.
        </AppText>
        <CertificateCheck onScanQr={() => navigation.navigate('QrScan')} />
      </Card>

      <InstagramBand />

      {/* FAQ */}
      <View style={styles.section}>
        <AppText variant="h2" accessibilityRole="header">
          Tez-tez verilən suallar
        </AppText>
        <View style={[styles.faq, { borderColor: app.border, backgroundColor: app.surface }]}>
          {faqItems.map((item, index) => {
            const isOpen = openFaq === index;
            return (
              <View
                key={item.question}
                style={index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]}
              >
                <Pressable
                  onPress={() => toggleFaq(index)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  style={({ pressed }) => [styles.faqHead, pressed && { backgroundColor: app.hoverBg }]}
                >
                  <AppText variant="label" tone="heading" style={styles.flex}>
                    {item.question}
                  </AppText>
                  <Icon name={isOpen ? 'minus' : 'plus'} size={20} color={app.primary} />
                </Pressable>
                {isOpen ? (
                  <AppText variant="small" style={styles.faqBody}>
                    {item.answer}
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>

      {/* Blog */}
      {blog.isLoading ? (
        <Skeleton height={160} rounded={radius.lg} />
      ) : (blog.data?.length ?? 0) > 0 ? (
        <View style={styles.section}>
          <AppText variant="h2" accessibilityRole="header">
            Blog
          </AppText>
          <AppText variant="small" tone="muted">
            Sinif təcrübəsi, rəqəmsal alətlər və müəllif olmaq haqqında qısa yazılar.
          </AppText>
          {blog.data!.slice(0, 3).map((post, index) => (
            <Card
              key={post.id}
              padded={false}
              onPress={() => navigation.navigate('BlogPost', { id: post.id })}
              accessibilityLabel={post.title}
              style={styles.blogCard}
            >
              <View style={[styles.cover, { backgroundColor: covers[index % covers.length] }]} />
              <View style={styles.blogBody}>
                <View style={styles.blogMeta}>
                  <StatusBadge tone="info">{post.tag}</StatusBadge>
                  <AppText variant="caption" tone="faint">
                    {post.readTime}
                  </AppText>
                </View>
                <AppText variant="h3">{post.title}</AppText>
                <AppText variant="small" tone="muted">
                  {post.excerpt}
                </AppText>
                <AppText variant="label" tone="primary">
                  Oxu →
                </AppText>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      <Button fullWidth variant="secondary" icon="whatsapp" onPress={() => openUrl(WHATSAPP_URL)}>
        Sualınız var? WhatsApp-da yazın
      </Button>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xxxl },
  hero: { gap: spacing.md },
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1 },
  heroTitle: { fontSize: 28, lineHeight: 34 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  statsGrid: { gap: spacing.md, marginTop: -spacing.lg },
  section: { gap: spacing.md },
  sectionCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  flex: { flex: 1 },
  faq: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, minHeight: 56 },
  faqBody: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
  blogCard: { overflow: 'hidden' },
  cover: { height: 72 },
  blogBody: { padding: spacing.xl, gap: spacing.sm },
  blogMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
