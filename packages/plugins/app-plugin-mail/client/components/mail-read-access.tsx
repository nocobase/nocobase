import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { MAIL_ACCESS } from '../../shared/access.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

/** Mount data loaders only after the page visitor has the corresponding read action. */
export function MailReadAccess({
  action,
  children,
}: {
  readonly action: 'workspace' | 'teamView' | 'settingsRead';
  readonly children: ReactElement;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const { can, isPending } = useCan(MAIL_ACCESS[action]);
  if (can) return children;
  return (
    <p className='p-4 text-muted-foreground' role='status'>
      {t(isPending ? 'pages.loading' : 'access.denied')}
    </p>
  );
}
