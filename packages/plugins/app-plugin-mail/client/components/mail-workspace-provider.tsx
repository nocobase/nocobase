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
import type { MailTemplateVariables } from '../contracts/composer.js';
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

const NO_TEMPLATE_VARIABLES: MailTemplateVariables = {};

/**
 * Registered as the plugin's React provider, around the shell and its pages. While one of the Mail pages is open —
 * `/mailboxes`, `/mailboxes/team` or `/mailboxes/accounts` — it loads the shared Mail navigation once for a person who may use Mail
 * and keeps it, with the composer those pages open, as they move between the pages and open or close the phone's
 * drawer. It follows changes made in other windows itself. Elsewhere it sends no request.
 */
export function MailWorkspaceProvider({
  children,
}: PropsWithChildren): ReactElement {
  const { pathname } = useLocation();
  const [navigation, setNavigation] = useState<MailNavigationState>();
  const [templateVariables, setTemplateVariables] = useState(
    NO_TEMPLATE_VARIABLES,
  );
  const wanted = isMailPath(pathname);
  const provideTemplateVariables = useCallback(
    (variables: MailTemplateVariables) => {
      setTemplateVariables(variables);
      return () =>
        setTemplateVariables((current) =>
          current === variables ? NO_TEMPLATE_VARIABLES : current,
        );
    },
    [],
  );
  const value = useMemo(
    () => ({
      active: wanted,
      navigation: wanted ? navigation : undefined,
      provideTemplateVariables,
    }),
    [navigation, provideTemplateVariables, wanted],
  );
  return (
    <MailWorkspaceContext.Provider value={value}>
      {children}
      {wanted ? (
        <MailWorkspaceSession
          onChange={setNavigation}
          templateVariables={templateVariables}
        />
      ) : null}
    </MailWorkspaceContext.Provider>
  );
}

/**
 * The shared navigation while a Mail page is open. It checks the permission only then, so the provider itself asks
 * nothing of the authorization service on the other pages.
 */
function MailWorkspaceSession({
  onChange,
  templateVariables,
}: {
  readonly onChange: (navigation: MailNavigationState | undefined) => void;
  readonly templateVariables: MailTemplateVariables;
}): ReactElement | null {
  const { can } = useCan(MAIL_ACCESS.workspace);
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const navigation = useMailNavigation({ enabled: can, t });
  useEffect(
    () => onChange(can ? navigation : undefined),
    [can, navigation, onChange],
  );
  useEffect(() => () => onChange(undefined), [onChange]);
  return can ? (
    <MailComposerHost
      navigation={navigation}
      templateVariables={templateVariables}
    />
  ) : null;
}
