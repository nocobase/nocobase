import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, type ReactElement } from 'react';

import { MAIL_ACCESS } from '../../shared/access.js';
import type { MailTemplateVariables } from '../contracts/composer.js';
import {
  useMailNavigation,
  type MailNavigationState,
} from '../hooks/use-mail-navigation.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailComposerHost } from './mail-composer-host.js';

/**
 * The shared navigation while a Mail page is open. It checks the permission only then, so the provider itself asks
 * nothing of the authorization service on the other pages.
 */
export function MailWorkspaceSession({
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
