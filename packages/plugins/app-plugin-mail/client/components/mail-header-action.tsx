import { useTranslation } from '@nocobase/i18n/client';
import { Mail } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import { MAIL_PAGE_PATH } from '../../shared/paths.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Button } from './ui/button.js';
import { isMailPath } from '../hooks/use-mail-workspace.js';

/** The header's Mail button, selected on the Mail pages; the shell draws its unread badge (`useMailNavigationBadge`). */
export function MailHeaderAction(): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const { pathname } = useLocation();
  const active = isMailPath(pathname);
  const title = t('navigation.mail', { defaultValue: 'Mail' });
  return (
    <Button
      variant={active ? 'secondary' : 'ghost'}
      size='icon'
      aria-label={title}
      aria-current={active ? 'page' : undefined}
      title={title}
      nativeButton={false}
      render={<Link to={MAIL_PAGE_PATH} />}
    >
      <Mail aria-hidden='true' />
    </Button>
  );
}
