import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** Komponent xaricindən (məs. sessiya bitəndə AuthProvider-dən) naviqasiya üçün. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
