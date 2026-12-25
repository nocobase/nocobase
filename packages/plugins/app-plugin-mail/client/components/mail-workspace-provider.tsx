import {
  lazy,
  Suspense,
  useCallback,
  useMemo,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { useLocation } from 'react-router';

import type { MailTemplateVariables } from '../contracts/composer.js';
import type { MailNavigationState } from '../hooks/use-mail-navigation.js';
import {
  isMailPath,
  MailWorkspaceContext,
} from '../hooks/use-mail-workspace.js';

// Every page of the application renders this provider, so the navigation and the composer, with its editor and date
// picker, are a separate download. The Mail pages contain both too, so it costs them no extra wait.
const MailWorkspaceSession = lazy(async () => ({
  default: (await import('./mail-workspace-session.js')).MailWorkspaceSession,
}));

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
        <Suspense fallback={null}>
          <MailWorkspaceSession
            onChange={setNavigation}
            templateVariables={templateVariables}
          />
        </Suspense>
      ) : null}
    </MailWorkspaceContext.Provider>
  );
}
