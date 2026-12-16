import { useTranslation } from '@nocobase/i18n/client';

import { useMailExtensions } from '../../extensions.js';
import type { MailProviderSettingText } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { BUILT_IN_PROVIDER_TYPES } from './model.js';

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
      // A registered type brings its own label.
      (BUILT_IN_PROVIDER_TYPES as readonly string[]).includes(provider.type)
        ? t(`pages.settings.providerTypes.${provider.type}`, {
            defaultValue: provider.label ?? provider.type,
          })
        : provider.label,
    );
}

/** The text of a registered type's setting: as written, or translated from the registering plugin's locales. */
export function useSettingText(): (text: MailProviderSettingText) => string {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (text) =>
    typeof text === 'string'
      ? text
      : t(text.key, { ns: text.ns, defaultValue: text.key });
}
