import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { useLocation } from 'react-router';

import { MAIL_ACCESS } from '../../shared/access.js';
import {
  useMailNavigation,
  type MailNavigationState,
} from '../hooks/use-mail-navigation.js';
import {
  isMailPath,
  MailWorkspaceContext,
} from '../hooks/use-mail-workspace.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailComposerHost } from './mail-composer-host.js';

/**
 * Registered as the plugin's React provider, around the shell and its pages. It sleeps until a Mail page draws the
 * shared navigation — the Mail route sidebar or the workspace inside it — then, for a person who may use Mail, loads it
 * once and keeps it while they move between `/mail`, `/mail/team` and `/mail/accounts`, with the composer those pages
 * open. Elsewhere it sends no request.
 */
export function MailWorkspaceProvider({
  children,
}: PropsWithChildren): ReactElement {
  const { pathname } = useLocation();
  const [subscribers, setSubscribers] = useState(0);
  const [navigation, setNavigation] = useState<MailNavigationState>();
  const wanted = isMailPath(pathname) && subscribers > 0;
  const subscribe = useCallback(() => {
    setSubscribers((count) => count + 1);
    return () => setSubscribers((count) => count - 1);
  }, []);
  const value = useMemo(
    () => ({ navigation: wanted ? navigation : undefined, subscribe }),
    [navigation, subscribe, wanted],
  );
  return (
    <MailWorkspaceContext.Provider value={value}>
      {children}
      {wanted ? <MailWorkspaceSession onChange={setNavigation} /> : null}
    </MailWorkspaceContext.Provider>
  );
}

/**
 * The shared navigation while it is wanted. It checks the permission only then, so the provider itself asks nothing
 * of the authorization service on the other pages.
 */
function MailWorkspaceSession({
  onChange,
}: {
  readonly onChange: (navigation: MailNavigationState | undefined) => void;
}): ReactElement | null {
  const { can } = useCan(MAIL_ACCESS.workspace);
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const navigation = useMailNavigation({ enabled: can, t });
  useEffect(
    () => onChange(can ? navigation : undefined),
    [can, navigation, onChange],
  );
  useEffect(() => () => onChange(undefined), [onChange]);
  return can ? <MailComposerHost navigation={navigation} /> : null;
}
