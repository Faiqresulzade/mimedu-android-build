import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { useAuth } from '../hooks/useAuth';
import { strings } from '../lib/strings';
import { NotificationsButton } from '../components/NotificationsButton';
import { CartButton } from '../components/CartButton';
import { HomeScreen } from '../screens/public/HomeScreen';
import { TrainingsScreen } from '../screens/public/TrainingsScreen';
import { ResourcesScreen } from '../screens/public/ResourcesScreen';
import { FoldersScreen } from '../screens/public/FoldersScreen';
import { ExamsScreen } from '../screens/public/ExamsScreen';
import { ProfileScreen } from '../screens/public/ProfileScreen';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons: Record<keyof MainTabParamList, [active: string, inactive: string]> = {
  Home: ['home', 'home-outline'],
  Trainings: ['school', 'school-outline'],
  Resources: ['bookshelf', 'bookshelf'],
  PupilExams: ['clipboard-text', 'clipboard-text-outline'],
  Folders: ['folder', 'folder-outline'],
  Profile: ['account-circle', 'account-circle-outline'],
};

/** Sınaqlar stack ekranıdır; tabda da eyni ekran işləyir (yalnız `navigate` istifadə edir). */
const examsTab = () => ExamsScreen as unknown as React.ComponentType;

const renderHeaderButtons = () => (
  <View style={styles.header}>
    <NotificationsButton />
    <CartButton />
  </View>
);

const styles = StyleSheet.create({ header: { flexDirection: 'row' } });

function tabIcon(name: keyof MainTabParamList) {
  const [active, inactive] = tabIcons[name];
  return ({ focused, color, size }: { focused: boolean; color: string; size: number }) => (
    <Icon name={focused ? active : inactive} color={color} size={size} />
  );
}

export function MainTabs() {
  const { app } = useAppTheme();
  // Şagird hesabında təlim və qovluq tabları yoxdur.
  const { isPupil } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 18, color: app.heading },
        headerStyle: { backgroundColor: app.surface },
        headerShadowVisible: false,
        headerRight: renderHeaderButtons,
        headerRightContainerStyle: { paddingRight: 8 },
        tabBarActiveTintColor: app.primary,
        tabBarInactiveTintColor: app.muted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: app.surface, borderTopColor: app.border },
        tabBarIcon: tabIcon(route.name),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: strings.appName, tabBarLabel: strings.tabs.home }}
      />
      {!isPupil ? (
        <Tab.Screen
          name="Trainings"
          getComponent={() => TrainingsScreen}
          options={{ title: strings.titles.trainings, tabBarLabel: strings.tabs.trainings }}
        />
      ) : null}
      {isPupil ? (
        <Tab.Screen
          name="PupilExams"
          getComponent={examsTab}
          options={{ title: strings.titles.exams, tabBarLabel: strings.tabs.exams }}
        />
      ) : null}
      <Tab.Screen
        name="Resources"
        getComponent={() => ResourcesScreen}
        options={{
          title: isPupil ? strings.tabs.pupilResources : strings.titles.resources,
          tabBarLabel: isPupil ? strings.tabs.pupilResources : strings.tabs.resources,
        }}
      />
      {!isPupil ? (
        <Tab.Screen
          name="Folders"
          getComponent={() => FoldersScreen}
          options={{ title: strings.titles.folders, tabBarLabel: strings.tabs.folders }}
        />
      ) : null}
      <Tab.Screen
        name="Profile"
        getComponent={() => ProfileScreen}
        options={{ title: strings.titles.profile, tabBarLabel: strings.tabs.profile }}
      />
    </Tab.Navigator>
  );
}
