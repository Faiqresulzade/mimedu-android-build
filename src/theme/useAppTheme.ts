import { useTheme } from 'react-native-paper';
import type { AppTheme } from './index';

/** Paper temasını `app` semantik rəngləri ilə birlikdə qaytarır. */
export const useAppTheme = () => useTheme<AppTheme>();
