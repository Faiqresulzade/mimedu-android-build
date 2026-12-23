import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * Veb marşrutları ilə eyni yollar — sertifikatdakı QR (`https://mimedu.az/sertifikat-yoxla/:code`)
 * və paylaşılan linklər tətbiqdə açılsın.
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['mimedu://', 'https://mimedu.az', 'https://www.mimedu.az'],
  config: {
    screens: {
      Main: {
        screens: {
          Home: '',
          Trainings: 'telimler',
          Resources: 'resurslar',
          Folders: 'qovluqlar',
          Profile: 'profil',
        },
      },
      TrainingDetail: 'telimler/:id',
      TrainingLessons: 'telimler/:id/dersler',
      ResourceDetail: 'resurslar/:id',
      ExamDetail: 'sinaqlar/:id',
      ExamRun: 'sinaqlar/:id/cehd/:attemptId',
      ExamResult: 'sinaq-neticesi/:attemptId',
      Quiz: 'imtahan/:resourceId',
      Author: 'muellif/:id',
      BlogPost: 'blog/:id',
      Prompts: 'promptlar',
      About: 'haqqimizda',
      CertificateVerify: 'sertifikat-yoxla/:code?',
      Login: 'giris',
      Cart: 'sebet',
      Orders: 'sifarisler',
      Exams: 'sinaqlar',
      Register: 'qeydiyyat',
      MyTrainings: 'panel/telimlerim',
      Purchased: 'panel/aldiqlarim',
      MyCertificates: 'panel/sertifikatlarim',
      TeacherPanel: 'panel',
      TeacherResources: 'panel/resurslarim',
      TeacherUpload: 'panel/yukle',
      TeacherQuizBuilder: 'panel/imtahanlar',
      TeacherExams: 'panel/sinaqlarim',
      TeacherEarnings: 'panel/qazanc',
      Ksq: 'panel/ksq-yoxlama',
      AdminDashboard: 'admin/icmal',
      AdminModeration: { path: 'admin/moderasiya', alias: ['admin/sinaqlar'] },
      AdminUsers: 'admin/istifadeciler',
      AdminSales: 'admin/satis',
      AdminCertificates: 'admin/sertifikatlar',
      AdminLogs: 'admin/loglar',
      AdminPanel: 'admin',
      AdminAiUsage: 'admin/ai-xerci',
      AdminPayouts: 'admin/odenisler',
      AdminFolders: 'admin/qovluqlar',
      AdminTrainings: 'admin/telimler',
      AdminVerifications: 'admin/muellim-tesdiqi',
      TeacherVerification: 'panel/tesdiq',
      Contact: 'elaqe',
      FolderDetail: 'qovluqlar/:id',
      MyFolders: 'panel/qovluqlarim',
      ForgotPassword: 'sifre-unutdum',
      ChangePassword: 'sifre',
      Notifications: 'bildirisler',
    },
  },
};
