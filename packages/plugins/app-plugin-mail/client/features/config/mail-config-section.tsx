/**
 * The `mail` section's panel on System settings › Application configuration: the OAuth redirect URL to register with
 * Google or Microsoft, ready to copy, then the page's own Providers card and the remaining Mail settings. Loaded only
 * when the section is opened.
 */
import type { ConfigSectionComponentProps } from '@nocobase/app-client/config';
import { useTranslation } from '@nocobase/i18n/client';
import { Link2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { useHref } from 'react-router';

import { CopyButton } from '../../components/mail-copy-button.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { resolveCallbackOrigin, resolveCallbackUrl } from './callback-url.js';
import { MAIL_PROVIDERS_PATH } from './register.js';

/**
 * The redirect URL the server registers: the application's public origin, when `app.publicOrigin` sets one, and its
 * public base path, which the router's base name is.
 */
function useCallbackUrl(configured: unknown, publicOrigin: unknown): string {
  const basePath = useHref('/');
  const browserOrigin = window.location.origin;
  return resolveCallbackUrl(
    configured,
    resolveCallbackOrigin(publicOrigin, browserOrigin),
    basePath,
    browserOrigin,
  );
}

export default function MailConfigSection({
  section,
  items,
  allItems,
  namedEntries,
  ui,
}: ConfigSectionComponentProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const callbackUrl = useCallbackUrl(
    items.find((item) => item.path === `${section}.oauthCallbackUrl`)?.value,
    allItems.find((item) => item.path === 'app.publicOrigin')?.value,
  );
  const providers = namedEntries.find(
    (group) => group.path === MAIL_PROVIDERS_PATH,
  );
  return (
    <div className='space-y-3' data-mail-config-panel>
      <section
        aria-label={t('configForms.callback.title')}
        className='flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:items-center sm:p-4'
      >
        <Link2
          aria-hidden='true'
          className='hidden size-4 shrink-0 text-primary sm:block'
        />
        <div className='min-w-0 flex-1 space-y-1'>
          <p className='text-sm font-medium'>
            {t('configForms.callback.title')}
          </p>
          <p className='text-xs text-muted-foreground'>
            {t('configForms.callback.description')}
          </p>
          <code
            className='block font-mono text-xs break-all'
            data-mail-callback-url
          >
            {callbackUrl}
          </code>
        </div>
        <CopyButton
          className='self-start sm:self-auto'
          label={t('pages.settings.copyCallbackUrl', {
            defaultValue: 'Copy the OAuth redirect URL',
          })}
          value={callbackUrl}
        />
      </section>
      {providers && <ui.NamedEntriesCard group={providers} />}
      {namedEntries
        .filter((group) => group !== providers)
        .map((group) => (
          <ui.NamedEntriesCard key={group.path} group={group} />
        ))}
      <ui.ItemList items={items} />
    </div>
  );
}
