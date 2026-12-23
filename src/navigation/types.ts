import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

/** Alt tab bar — veb-in əsas bölmələri. */
export type MainTabParamList = {
  Home: undefined;
  Trainings: undefined;
  Resources: undefined;
  /** Yalnız şagird hesabında: «Sınaqlar» tabı. */
  PupilExams: undefined;
  Folders: undefined;
  Profile: undefined;
};

/** Login-dən sonra qayıdılacaq ekran (veb-dəki `state.from`). */
export type RedirectTarget = {
  [K in keyof RootStackParamList]: { name: K; params?: RootStackParamList[K] };
}[keyof RootStackParamList];

export type RootStackParamList = {
  Main: NavigatorScreenParams<MainTabParamList> | undefined;

  // Publik
  TrainingDetail: { id: string };
  ResourceDetail: { id: string };
  Author: { id: string };
  ExamDetail: { id: string };
  BlogPost: { id: string };
  Prompts: undefined;
  About: undefined;
  CertificateVerify: { code?: string } | undefined;
  QrScan: undefined;

  // Auth
  Login: { redirect?: RedirectTarget; message?: string } | undefined;
  Register: { redirect?: RedirectTarget } | undefined;

  // Qorunan
  Cart: undefined;
  Checkout: undefined;
  Orders: undefined;
  TrainingLessons: { id: string };
  Quiz: { resourceId: string };
  ExamRun: { id: string; attemptId: string };
  ExamResult: { attemptId: string };
  MyCertificates: undefined;
  MyTrainings: undefined;
  Purchased: undefined;

  // Rol panelləri
  TeacherPanel: undefined;
  TeacherResources: undefined;
  TeacherUpload: undefined;
  TeacherQuizBuilder: undefined;
  TeacherExams: undefined;
  /** `id` — redaktə, `copyOf` — nüsxə, boş — yeni sınaq. */
  TeacherExamBuilder: { id?: string; copyOf?: string } | undefined;
  TeacherExamManage: { id: string };
  /** `kind`: sinif kodu ilə (`class`) və ya hesabla (`account`) işləyib. */
  TeacherExamAnswers: { id: string; kind: 'class' | 'account'; name: string };
  ExamQuestions: { id: string };
  TeacherEarnings: undefined;
  Ksq: undefined;
  KsqKey: { testId?: string } | undefined;
  KsqCheck: { testId: string };
  KsqResults: { testId?: string } | undefined;
  AdminPanel: undefined;
  AdminDashboard: undefined;
  AdminModeration: undefined;
  AdminUsers: undefined;
  AdminSales: undefined;
  AdminCertificates: undefined;
  AdminLogs: undefined;
  AdminAiUsage: undefined;
  AdminPayouts: undefined;
  AdminFolderMembers: { id: string };
  AdminFolderForm: { id?: string } | undefined;
  AdminFolders: undefined;
  AdminEnrollments: { id: string; name: string };
  AdminTrainingForm: { id?: string } | undefined;
  AdminTrainings: undefined;
  AdminVerifications: undefined;
  TeacherVerification: undefined;
  Exams: undefined;
  Contact: undefined;
  FolderDetail: { id: string };
  MyFolders: undefined;
  ForgotPassword: undefined;
  ChangePassword: undefined;
  Notifications: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type MainTabScreenProps<T extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
