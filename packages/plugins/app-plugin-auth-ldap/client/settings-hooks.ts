/** The hooks the LDAP settings page is built from: loading the settings and translating issues and test steps. */
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';

import type {
  LdapConnectionTestStage,
  LdapSettingsIssue,
  LdapSettingsView,
} from '../shared/types.js';
import { AUTH_LDAP_NAMESPACE } from './namespace.js';

/** The connection-test permission, declared once with the server's (`shared/access.ts`). */
export { LDAP_CONNECTION_TEST_PERMISSION } from '../shared/access.js';

/** Loads `GET /api/authLdap/settings`, with a `refetch` for a retry; `enabled: false` loads nothing. */
export function useLdapSettings(enabled = true): {
  readonly data?: LdapSettingsView;
  readonly error?: unknown;
  readonly isPending: boolean;
  readonly refetch: () => void;
} {
  const api = useApiClient();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    readonly data?: LdapSettingsView;
    readonly error?: unknown;
    readonly isPending: boolean;
  }>({ isPending: true });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api
      .request<{ readonly data: LdapSettingsView }>({
        path: 'authLdap/settings',
      })
      .then(
        (response) => {
          if (active) setState({ data: response.data, isPending: false });
        },
        (error: unknown) => {
          if (active) setState({ error, isPending: false });
        },
      );
    return () => {
      active = false;
    };
  }, [api, attempt, enabled]);
  const refetch = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, refetch };
}

/** Translates a configuration issue from its code, with the English text as the fallback. */
export function useIssueText(): (
  issue: Pick<LdapSettingsIssue, 'code' | 'params' | 'message'>,
) => string {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  return useCallback(
    (issue) =>
      t(`issues.${issue.code}`, {
        ...issue.params,
        defaultValue: issue.message,
      }),
    [t],
  );
}

/** Translates a connection-test step from its code; a configuration step names the setting it is about. */
export function useStageText(): (stage: LdapConnectionTestStage) => string {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const issueText = useIssueText();
  return useCallback(
    (stage) =>
      stage.stage === 'config' && typeof stage.params.path === 'string'
        ? `ldap.${stage.params.path} ${issueText({ ...stage, message: stage.message.replace(/^ldap\.\S+ /u, '') })}`
        : t(`diagnostics.${stage.code}`, {
            ...stage.params,
            defaultValue: stage.message,
          }),
    [issueText, t],
  );
}
