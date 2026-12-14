import { useTranslation } from '@nocobase/i18n/client';

import { useMailExtensions } from '../../extensions.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';

/** A Provider type's title: what the application registered for it, or the server's label. */
export function useProviderTypeTitle(): (
  type: string,
  label?: string,
) => string {
  const providerTypes = useMailExtensions().providerTypes;
  return (type, label) => providerTypes.get(type)?.title ?? label ?? type;
}

/** A Provider's type as people know it, such as `Gmail` or `IMAP / SMTP`. */
export function useProviderTitle(): (provider: {
  readonly type: string;
  readonly label?: string;
}) => string {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const typeTitle = useProviderTypeTitle();
  return (provider) =>
    typeTitle(
      provider.type,
      t(`pages.settings.providerTypes.${provider.type}`, {
        defaultValue: provider.label ?? provider.type,
      }),
    );
}
