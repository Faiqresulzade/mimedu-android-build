import { Linking } from 'react-native';
import { getActionFromState, getStateFromPath } from '@react-navigation/native';
import { linking } from '../navigation/linking';
import { navigationRef } from '../navigation/navigationRef';
import { WEB_ORIGIN } from './constants';
import { toast } from './toast';

/** Xarici ünvan (brauzer, WhatsApp, zəng). Açan tətbiq yoxdursa çökmür. */
export function openUrl(url: string) {
  Linking.openURL(url).catch(() => toast('Link açılmadı.', 'error'));
}

/**
 * Saytdaxili yol (məs. bildirişdəki `/panel/tesdiq`): tətbiqdə uyğun ekran varsa orada,
 * yoxdursa saytda açılır.
 */
export function openSitePath(path: string) {
  const state = getStateFromPath(path.replace(/^\//, ''), linking.config as never);
  const action = state && getActionFromState(state, linking.config as never);
  if (action && navigationRef.isReady()) navigationRef.dispatch(action);
  else openUrl(`${WEB_ORIGIN}${path}`);
}
