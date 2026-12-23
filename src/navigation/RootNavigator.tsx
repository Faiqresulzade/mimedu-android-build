import React from 'react';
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
const guarded = {
  Cart: withAuthGuard(CartScreen),
  Checkout: withAuthGuard(CheckoutScreen),
  Orders: withAuthGuard(OrdersScreen),
  MyCertificates: withAuthGuard(MyCertificatesScreen),
  MyTrainings: withAuthGuard(MyTrainingsScreen),
  Purchased: withAuthGuard(PurchasedScreen),
  TrainingLessons: withAuthGuard(TrainingLessonsScreen, { message: 'Dərslər üçün hesaba daxil olun' }),
  Quiz: withAuthGuard(QuizScreen, { message: 'İmtahan üçün hesaba daxil olun' }),
  ExamRun: withAuthGuard(ExamRunScreen, { message: 'Sınaq üçün hesaba daxil olun' }),
  ExamResult: withAuthGuard(ExamResultScreen, { message: 'Sınaq üçün hesaba daxil olun' }),
  TeacherPanel: withAuthGuard(TeacherPanelScreen),
  TeacherResources: withAuthGuard(TeacherResourcesScreen),
  TeacherUpload: withAuthGuard(TeacherUploadScreen),
  TeacherQuizBuilder: withAuthGuard(TeacherQuizBuilderScreen),
  TeacherExams: withAuthGuard(TeacherExamsScreen),
  TeacherExamBuilder: withAuthGuard(TeacherExamBuilderScreen),
  TeacherExamManage: withAuthGuard(TeacherExamManageScreen),
  TeacherExamAnswers: withAuthGuard(TeacherExamAnswersScreen),
  ExamQuestions: withAuthGuard(ExamQuestionsScreen, { role: 'Admin' }),
  TeacherEarnings: withAuthGuard(TeacherEarningsScreen),
  Ksq: withAuthGuard(KsqScreen),
  KsqKey: withAuthGuard(KsqKeyScreen),
  KsqCheck: withAuthGuard(KsqCheckScreen),
  KsqResults: withAuthGuard(KsqResultsScreen),
  AdminPanel: withAuthGuard(AdminPanelScreen, { role: 'Admin' }),
  AdminDashboard: withAuthGuard(AdminDashboardScreen, { role: 'Admin' }),
  AdminModeration: withAuthGuard(AdminModerationScreen, { role: 'Admin' }),
  AdminUsers: withAuthGuard(AdminUsersScreen, { role: 'Admin' }),
  AdminSales: withAuthGuard(AdminSalesScreen, { role: 'Admin' }),
  AdminCertificates: withAuthGuard(AdminCertificatesScreen, { role: 'Admin' }),
  AdminLogs: withAuthGuard(AdminLogsScreen, { role: 'Admin' }),
  AdminAiUsage: withAuthGuard(AdminAiUsageScreen, { role: 'Admin' }),
  AdminPayouts: withAuthGuard(AdminPayoutsScreen, { role: 'Admin' }),
  AdminFolderMembers: withAuthGuard(AdminFolderMembersScreen, { role: 'Admin' }),
  AdminFolderForm: withAuthGuard(AdminFolderFormScreen, { role: 'Admin' }),
  AdminFolders: withAuthGuard(AdminFoldersScreen, { role: 'Admin' }),
  AdminEnrollments: withAuthGuard(AdminEnrollmentsScreen, { role: 'Admin' }),
  AdminTrainingForm: withAuthGuard(AdminTrainingFormScreen, { role: 'Admin' }),
  AdminTrainings: withAuthGuard(AdminTrainingsScreen, { role: 'Admin' }),
  AdminVerifications: withAuthGuard(AdminVerificationsScreen, { role: 'Admin' }),
  TeacherVerification: withAuthGuard(TeacherVerificationScreen),
  MyFolders: withAuthGuard(MyFoldersScreen),
  ChangePassword: withAuthGuard(ChangePasswordScreen),
  Notifications: withAuthGuard(NotificationsScreen),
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
      <Stack.Screen name="TrainingDetail" component={TrainingDetailScreen} options={{ title: t.trainingDetail }} />
      <Stack.Screen name="ResourceDetail" component={ResourceDetailScreen} options={{ title: t.resourceDetail }} />
      <Stack.Screen name="Author" component={AuthorScreen} options={{ title: t.author }} />
      <Stack.Screen name="Exams" component={ExamsScreen} options={{ title: t.exams }} />
      <Stack.Screen name="ExamDetail" component={ExamDetailScreen} options={{ title: t.examDetail }} />
      <Stack.Screen name="BlogPost" component={BlogPostScreen} options={{ title: t.blogPost }} />
      <Stack.Screen name="Prompts" component={PromptsScreen} options={{ title: t.prompts }} />
      <Stack.Screen name="About" component={AboutScreen} options={{ title: t.about }} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: t.forgotPassword }} />
      <Stack.Screen name="FolderDetail" component={FolderDetailScreen} options={{ title: t.folderDetail }} />
      <Stack.Screen name="Contact" component={ContactScreen} options={{ title: t.contact }} />
      <Stack.Screen name="CertificateVerify" component={CertificateVerifyScreen} options={{ title: t.certificateVerify }} />
      <Stack.Screen name="QrScan" component={QrScanScreen} options={{ title: t.qrScan }} />

      {/* Öyrənmə və alış */}
      <Stack.Screen name="TrainingLessons" component={guarded.TrainingLessons} options={{ title: t.trainingLessons }} />
      <Stack.Screen name="Quiz" component={guarded.Quiz} options={{ title: t.quiz }} />
      <Stack.Screen name="ExamRun" component={guarded.ExamRun} options={{ title: t.examRun, gestureEnabled: false }} />
      <Stack.Screen name="ExamResult" component={guarded.ExamResult} options={{ title: t.examResult }} />
      <Stack.Screen name="Cart" component={guarded.Cart} options={{ title: t.cart }} />
      <Stack.Screen name="Checkout" component={guarded.Checkout} options={{ title: t.checkout }} />
      <Stack.Screen name="Orders" component={guarded.Orders} options={{ title: t.orders }} />
      <Stack.Screen name="MyCertificates" component={guarded.MyCertificates} options={{ title: t.myCertificates }} />
      <Stack.Screen name="MyTrainings" component={guarded.MyTrainings} options={{ title: t.myTrainings }} />
      <Stack.Screen name="Purchased" component={guarded.Purchased} options={{ title: t.purchased }} />

      {/* Müəllim paneli */}
      <Stack.Screen name="Notifications" component={guarded.Notifications} options={{ title: t.notifications }} />
      <Stack.Screen name="ChangePassword" component={guarded.ChangePassword} options={{ title: t.changePassword }} />
      <Stack.Screen name="MyFolders" component={guarded.MyFolders} options={{ title: t.myFolders }} />
      <Stack.Screen name="TeacherVerification" component={guarded.TeacherVerification} options={{ title: t.teacherVerification }} />
      <Stack.Screen name="TeacherPanel" component={guarded.TeacherPanel} options={{ title: t.teacherPanel }} />
      <Stack.Screen name="TeacherResources" component={guarded.TeacherResources} options={{ title: t.teacherResources }} />
      <Stack.Screen name="TeacherUpload" component={guarded.TeacherUpload} options={{ title: t.teacherUpload }} />
      <Stack.Screen name="TeacherQuizBuilder" component={guarded.TeacherQuizBuilder} options={{ title: t.teacherQuiz }} />
      <Stack.Screen name="TeacherExams" component={guarded.TeacherExams} options={{ title: t.teacherExams }} />
      <Stack.Screen name="TeacherExamBuilder" component={guarded.TeacherExamBuilder} options={{ title: t.teacherExamBuilder }} />
      <Stack.Screen name="TeacherExamManage" component={guarded.TeacherExamManage} options={{ title: t.teacherExamManage }} />
      <Stack.Screen name="TeacherExamAnswers" component={guarded.TeacherExamAnswers} options={{ title: t.teacherExamAnswers }} />
      <Stack.Screen name="ExamQuestions" component={guarded.ExamQuestions} options={{ title: t.examQuestions }} />
      <Stack.Screen name="TeacherEarnings" component={guarded.TeacherEarnings} options={{ title: t.teacherEarnings }} />
      <Stack.Screen name="Ksq" component={guarded.Ksq} options={{ title: t.ksq }} />
      <Stack.Screen name="KsqKey" component={guarded.KsqKey} options={{ title: t.ksqKey }} />
      <Stack.Screen name="KsqCheck" component={guarded.KsqCheck} options={{ title: t.ksqCheck }} />
      <Stack.Screen name="KsqResults" component={guarded.KsqResults} options={{ title: t.ksqResults }} />

      {/* Admin paneli */}
      <Stack.Screen name="AdminPanel" component={guarded.AdminPanel} options={{ title: t.adminPanel }} />
      <Stack.Screen name="AdminDashboard" component={guarded.AdminDashboard} options={{ title: t.adminDashboard }} />
      <Stack.Screen name="AdminModeration" component={guarded.AdminModeration} options={{ title: t.adminModeration }} />
      <Stack.Screen name="AdminUsers" component={guarded.AdminUsers} options={{ title: t.adminUsers }} />
      <Stack.Screen name="AdminSales" component={guarded.AdminSales} options={{ title: t.adminSales }} />
      <Stack.Screen name="AdminCertificates" component={guarded.AdminCertificates} options={{ title: t.adminCertificates }} />
      <Stack.Screen name="AdminVerifications" component={guarded.AdminVerifications} options={{ title: t.adminVerifications }} />
      <Stack.Screen name="AdminTrainings" component={guarded.AdminTrainings} options={{ title: t.adminTrainings }} />
      <Stack.Screen name="AdminTrainingForm" component={guarded.AdminTrainingForm} options={{ title: t.adminTrainingForm }} />
      <Stack.Screen name="AdminEnrollments" component={guarded.AdminEnrollments} options={{ title: t.adminEnrollments }} />
      <Stack.Screen name="AdminFolders" component={guarded.AdminFolders} options={{ title: t.adminFolders }} />
      <Stack.Screen name="AdminFolderForm" component={guarded.AdminFolderForm} options={{ title: t.adminFolderForm }} />
      <Stack.Screen name="AdminFolderMembers" component={guarded.AdminFolderMembers} options={{ title: t.adminFolderMembers }} />
      <Stack.Screen name="AdminPayouts" component={guarded.AdminPayouts} options={{ title: t.adminPayouts }} />
      <Stack.Screen name="AdminAiUsage" component={guarded.AdminAiUsage} options={{ title: t.adminAiUsage }} />
      <Stack.Screen name="AdminLogs" component={guarded.AdminLogs} options={{ title: t.adminLogs }} />

      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: t.login }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: t.register }} />
      </Stack.Group>
    </Stack.Navigator>
  );
}
