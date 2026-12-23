import React, { type ComponentType } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { fonts } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { strings } from '../lib/strings';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';
import { withAuthGuard } from './withAuthGuard';
import { TrainingDetailScreen } from '../screens/public/TrainingDetailScreen';
import { TrainingLessonsScreen } from '../screens/public/TrainingLessonsScreen';
import { ResourceDetailScreen } from '../screens/public/ResourceDetailScreen';
import { AuthorScreen } from '../screens/public/AuthorScreen';
import { ExamDetailScreen } from '../screens/public/ExamDetailScreen';
import { ExamsScreen } from '../screens/public/ExamsScreen';
import { ExamRunScreen } from '../screens/public/ExamRunScreen';
import { ExamResultScreen } from '../screens/public/ExamResultScreen';
import { QuizScreen } from '../screens/public/QuizScreen';
import { BlogPostScreen } from '../screens/public/BlogPostScreen';
import { PromptsScreen } from '../screens/public/PromptsScreen';
import { AboutScreen } from '../screens/public/AboutScreen';
import { CertificateVerifyScreen } from '../screens/public/CertificateVerifyScreen';
import { QrScanScreen } from '../screens/public/QrScanScreen';
import { CartScreen } from '../screens/public/CartScreen';
import { CheckoutScreen } from '../screens/public/CheckoutScreen';
import { OrdersScreen } from '../screens/public/OrdersScreen';
import { MyCertificatesScreen } from '../screens/public/MyCertificatesScreen';
import { MyTrainingsScreen } from '../screens/public/MyTrainingsScreen';
import { PurchasedScreen } from '../screens/public/PurchasedScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { TeacherPanelScreen } from '../screens/teacher/TeacherPanelScreen';
import { TeacherResourcesScreen } from '../screens/teacher/TeacherResourcesScreen';
import { TeacherUploadScreen } from '../screens/teacher/TeacherUploadScreen';
import { TeacherQuizBuilderScreen } from '../screens/teacher/TeacherQuizBuilderScreen';
import { TeacherExamsScreen } from '../screens/teacher/TeacherExamsScreen';
import { TeacherExamBuilderScreen } from '../screens/teacher/TeacherExamBuilderScreen';
import { TeacherExamManageScreen } from '../screens/teacher/TeacherExamManageScreen';
import { TeacherExamAnswersScreen } from '../screens/teacher/TeacherExamAnswersScreen';
import { ExamQuestionsScreen } from '../screens/admin/ExamQuestionsScreen';
import { TeacherEarningsScreen } from '../screens/teacher/TeacherEarningsScreen';
import { KsqScreen } from '../screens/teacher/ksq/KsqScreen';
import { KsqKeyScreen } from '../screens/teacher/ksq/KsqKeyScreen';
import { KsqCheckScreen } from '../screens/teacher/ksq/KsqCheckScreen';
import { KsqResultsScreen } from '../screens/teacher/ksq/KsqResultsScreen';
import { AdminPanelScreen } from '../screens/admin/AdminPanelScreen';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminModerationScreen } from '../screens/admin/AdminModerationScreen';
import { AdminUsersScreen } from '../screens/admin/AdminUsersScreen';
import { AdminSalesScreen } from '../screens/admin/AdminSalesScreen';
import { AdminCertificatesScreen } from '../screens/admin/AdminCertificatesScreen';
import { AdminLogsScreen } from '../screens/admin/AdminLogsScreen';
import { NotificationsScreen } from '../screens/public/NotificationsScreen';
import { ChangePasswordScreen } from '../screens/auth/ChangePasswordScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { MyFoldersScreen } from '../screens/public/MyFoldersScreen';
import { FolderDetailScreen } from '../screens/public/FolderDetailScreen';
import { ContactScreen } from '../screens/public/ContactScreen';
import { TeacherVerificationScreen } from '../screens/teacher/TeacherVerificationScreen';
import { AdminVerificationsScreen } from '../screens/admin/AdminVerificationsScreen';
import { AdminTrainingsScreen } from '../screens/admin/AdminTrainingsScreen';
import { AdminTrainingFormScreen } from '../screens/admin/AdminTrainingFormScreen';
import { AdminEnrollmentsScreen } from '../screens/admin/AdminEnrollmentsScreen';
import { AdminFoldersScreen } from '../screens/admin/AdminFoldersScreen';
import { AdminFolderFormScreen } from '../screens/admin/AdminFolderFormScreen';
import { AdminFolderMembersScreen } from '../screens/admin/AdminFolderMembersScreen';
import { AdminPayoutsScreen } from '../screens/admin/AdminPayoutsScreen';
import { AdminAiUsageScreen } from '../screens/admin/AdminAiUsageScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Qorunan ekranlar — veb `ProtectedRoute` mesajları ilə eyni.
/**
 * Ekranın kodu yalnız ilk açılanda yüklənir (inlineRequires) — tətbiq açılanda 60-a yaxın ekran birdən oxunmur.
 * Nəticə saxlanılır ki, ekran yenidən qurulmasın.
 */
function guard(load: () => ComponentType<any>, options?: Parameters<typeof withAuthGuard>[1]) {
  let screen: ComponentType<any> | undefined;
  return () => (screen ??= withAuthGuard(load(), options));
}

const guarded = {
  Cart: guard(() => CartScreen),
  Checkout: guard(() => CheckoutScreen),
  Orders: guard(() => OrdersScreen),
  MyCertificates: guard(() => MyCertificatesScreen),
  MyTrainings: guard(() => MyTrainingsScreen),
  Purchased: guard(() => PurchasedScreen),
  TrainingLessons: guard(() => TrainingLessonsScreen, { message: 'Dərslər üçün hesaba daxil olun' }),
  Quiz: guard(() => QuizScreen, { message: 'İmtahan üçün hesaba daxil olun' }),
  ExamRun: guard(() => ExamRunScreen, { message: 'Sınaq üçün hesaba daxil olun' }),
  ExamResult: guard(() => ExamResultScreen, { message: 'Sınaq üçün hesaba daxil olun' }),
  TeacherPanel: guard(() => TeacherPanelScreen),
  TeacherResources: guard(() => TeacherResourcesScreen),
  TeacherUpload: guard(() => TeacherUploadScreen),
  TeacherQuizBuilder: guard(() => TeacherQuizBuilderScreen),
  TeacherExams: guard(() => TeacherExamsScreen),
  TeacherExamBuilder: guard(() => TeacherExamBuilderScreen),
  TeacherExamManage: guard(() => TeacherExamManageScreen),
  TeacherExamAnswers: guard(() => TeacherExamAnswersScreen),
  ExamQuestions: guard(() => ExamQuestionsScreen, { role: 'Admin' }),
  TeacherEarnings: guard(() => TeacherEarningsScreen),
  Ksq: guard(() => KsqScreen),
  KsqKey: guard(() => KsqKeyScreen),
  KsqCheck: guard(() => KsqCheckScreen),
  KsqResults: guard(() => KsqResultsScreen),
  AdminPanel: guard(() => AdminPanelScreen, { role: 'Admin' }),
  AdminDashboard: guard(() => AdminDashboardScreen, { role: 'Admin' }),
  AdminModeration: guard(() => AdminModerationScreen, { role: 'Admin' }),
  AdminUsers: guard(() => AdminUsersScreen, { role: 'Admin' }),
  AdminSales: guard(() => AdminSalesScreen, { role: 'Admin' }),
  AdminCertificates: guard(() => AdminCertificatesScreen, { role: 'Admin' }),
  AdminLogs: guard(() => AdminLogsScreen, { role: 'Admin' }),
  AdminAiUsage: guard(() => AdminAiUsageScreen, { role: 'Admin' }),
  AdminPayouts: guard(() => AdminPayoutsScreen, { role: 'Admin' }),
  AdminFolderMembers: guard(() => AdminFolderMembersScreen, { role: 'Admin' }),
  AdminFolderForm: guard(() => AdminFolderFormScreen, { role: 'Admin' }),
  AdminFolders: guard(() => AdminFoldersScreen, { role: 'Admin' }),
  AdminEnrollments: guard(() => AdminEnrollmentsScreen, { role: 'Admin' }),
  AdminTrainingForm: guard(() => AdminTrainingFormScreen, { role: 'Admin' }),
  AdminTrainings: guard(() => AdminTrainingsScreen, { role: 'Admin' }),
  AdminVerifications: guard(() => AdminVerificationsScreen, { role: 'Admin' }),
  TeacherVerification: guard(() => TeacherVerificationScreen),
  MyFolders: guard(() => MyFoldersScreen),
  ChangePassword: guard(() => ChangePasswordScreen),
  Notifications: guard(() => NotificationsScreen),
};

export function RootNavigator() {
  const { app } = useAppTheme();
  const t = strings.titles;

  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 18, color: app.heading },
        headerStyle: { backgroundColor: app.surface },
        headerTintColor: app.heading,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: app.background },
      }}
    >
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />

      {/* Publik */}
      <Stack.Screen name="TrainingDetail" getComponent={() => TrainingDetailScreen} options={{ title: t.trainingDetail }} />
      <Stack.Screen name="ResourceDetail" getComponent={() => ResourceDetailScreen} options={{ title: t.resourceDetail }} />
      <Stack.Screen name="Author" getComponent={() => AuthorScreen} options={{ title: t.author }} />
      <Stack.Screen name="Exams" getComponent={() => ExamsScreen} options={{ title: t.exams }} />
      <Stack.Screen name="ExamDetail" getComponent={() => ExamDetailScreen} options={{ title: t.examDetail }} />
      <Stack.Screen name="BlogPost" getComponent={() => BlogPostScreen} options={{ title: t.blogPost }} />
      <Stack.Screen name="Prompts" getComponent={() => PromptsScreen} options={{ title: t.prompts }} />
      <Stack.Screen name="About" getComponent={() => AboutScreen} options={{ title: t.about }} />
      <Stack.Screen name="ForgotPassword" getComponent={() => ForgotPasswordScreen} options={{ title: t.forgotPassword }} />
      <Stack.Screen name="FolderDetail" getComponent={() => FolderDetailScreen} options={{ title: t.folderDetail }} />
      <Stack.Screen name="Contact" getComponent={() => ContactScreen} options={{ title: t.contact }} />
      <Stack.Screen name="CertificateVerify" getComponent={() => CertificateVerifyScreen} options={{ title: t.certificateVerify }} />
      <Stack.Screen name="QrScan" getComponent={() => QrScanScreen} options={{ title: t.qrScan }} />

      {/* Öyrənmə və alış */}
      <Stack.Screen name="TrainingLessons" getComponent={guarded.TrainingLessons} options={{ title: t.trainingLessons }} />
      <Stack.Screen name="Quiz" getComponent={guarded.Quiz} options={{ title: t.quiz }} />
      <Stack.Screen name="ExamRun" getComponent={guarded.ExamRun} options={{ title: t.examRun, gestureEnabled: false }} />
      <Stack.Screen name="ExamResult" getComponent={guarded.ExamResult} options={{ title: t.examResult }} />
      <Stack.Screen name="Cart" getComponent={guarded.Cart} options={{ title: t.cart }} />
      <Stack.Screen name="Checkout" getComponent={guarded.Checkout} options={{ title: t.checkout }} />
      <Stack.Screen name="Orders" getComponent={guarded.Orders} options={{ title: t.orders }} />
      <Stack.Screen name="MyCertificates" getComponent={guarded.MyCertificates} options={{ title: t.myCertificates }} />
      <Stack.Screen name="MyTrainings" getComponent={guarded.MyTrainings} options={{ title: t.myTrainings }} />
      <Stack.Screen name="Purchased" getComponent={guarded.Purchased} options={{ title: t.purchased }} />

      {/* Müəllim paneli */}
      <Stack.Screen name="Notifications" getComponent={guarded.Notifications} options={{ title: t.notifications }} />
      <Stack.Screen name="ChangePassword" getComponent={guarded.ChangePassword} options={{ title: t.changePassword }} />
      <Stack.Screen name="MyFolders" getComponent={guarded.MyFolders} options={{ title: t.myFolders }} />
      <Stack.Screen name="TeacherVerification" getComponent={guarded.TeacherVerification} options={{ title: t.teacherVerification }} />
      <Stack.Screen name="TeacherPanel" getComponent={guarded.TeacherPanel} options={{ title: t.teacherPanel }} />
      <Stack.Screen name="TeacherResources" getComponent={guarded.TeacherResources} options={{ title: t.teacherResources }} />
      <Stack.Screen name="TeacherUpload" getComponent={guarded.TeacherUpload} options={{ title: t.teacherUpload }} />
      <Stack.Screen name="TeacherQuizBuilder" getComponent={guarded.TeacherQuizBuilder} options={{ title: t.teacherQuiz }} />
      <Stack.Screen name="TeacherExams" getComponent={guarded.TeacherExams} options={{ title: t.teacherExams }} />
      <Stack.Screen name="TeacherExamBuilder" getComponent={guarded.TeacherExamBuilder} options={{ title: t.teacherExamBuilder }} />
      <Stack.Screen name="TeacherExamManage" getComponent={guarded.TeacherExamManage} options={{ title: t.teacherExamManage }} />
      <Stack.Screen name="TeacherExamAnswers" getComponent={guarded.TeacherExamAnswers} options={{ title: t.teacherExamAnswers }} />
      <Stack.Screen name="ExamQuestions" getComponent={guarded.ExamQuestions} options={{ title: t.examQuestions }} />
      <Stack.Screen name="TeacherEarnings" getComponent={guarded.TeacherEarnings} options={{ title: t.teacherEarnings }} />
      <Stack.Screen name="Ksq" getComponent={guarded.Ksq} options={{ title: t.ksq }} />
      <Stack.Screen name="KsqKey" getComponent={guarded.KsqKey} options={{ title: t.ksqKey }} />
      <Stack.Screen name="KsqCheck" getComponent={guarded.KsqCheck} options={{ title: t.ksqCheck }} />
      <Stack.Screen name="KsqResults" getComponent={guarded.KsqResults} options={{ title: t.ksqResults }} />

      {/* Admin paneli */}
      <Stack.Screen name="AdminPanel" getComponent={guarded.AdminPanel} options={{ title: t.adminPanel }} />
      <Stack.Screen name="AdminDashboard" getComponent={guarded.AdminDashboard} options={{ title: t.adminDashboard }} />
      <Stack.Screen name="AdminModeration" getComponent={guarded.AdminModeration} options={{ title: t.adminModeration }} />
      <Stack.Screen name="AdminUsers" getComponent={guarded.AdminUsers} options={{ title: t.adminUsers }} />
      <Stack.Screen name="AdminSales" getComponent={guarded.AdminSales} options={{ title: t.adminSales }} />
      <Stack.Screen name="AdminCertificates" getComponent={guarded.AdminCertificates} options={{ title: t.adminCertificates }} />
      <Stack.Screen name="AdminVerifications" getComponent={guarded.AdminVerifications} options={{ title: t.adminVerifications }} />
      <Stack.Screen name="AdminTrainings" getComponent={guarded.AdminTrainings} options={{ title: t.adminTrainings }} />
      <Stack.Screen name="AdminTrainingForm" getComponent={guarded.AdminTrainingForm} options={{ title: t.adminTrainingForm }} />
      <Stack.Screen name="AdminEnrollments" getComponent={guarded.AdminEnrollments} options={{ title: t.adminEnrollments }} />
      <Stack.Screen name="AdminFolders" getComponent={guarded.AdminFolders} options={{ title: t.adminFolders }} />
      <Stack.Screen name="AdminFolderForm" getComponent={guarded.AdminFolderForm} options={{ title: t.adminFolderForm }} />
      <Stack.Screen name="AdminFolderMembers" getComponent={guarded.AdminFolderMembers} options={{ title: t.adminFolderMembers }} />
      <Stack.Screen name="AdminPayouts" getComponent={guarded.AdminPayouts} options={{ title: t.adminPayouts }} />
      <Stack.Screen name="AdminAiUsage" getComponent={guarded.AdminAiUsage} options={{ title: t.adminAiUsage }} />
      <Stack.Screen name="AdminLogs" getComponent={guarded.AdminLogs} options={{ title: t.adminLogs }} />

      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="Login" getComponent={() => LoginScreen} options={{ title: t.login }} />
        <Stack.Screen name="Register" getComponent={() => RegisterScreen} options={{ title: t.register }} />
      </Stack.Group>
    </Stack.Navigator>
  );
}
