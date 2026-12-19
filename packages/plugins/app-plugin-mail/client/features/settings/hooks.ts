import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';

import { useMailExtensions } from '../../extensions.js';
import type { MailSettingsChange } from '../../mail-client.js';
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

/** Says that a change is saved and, while it is not in use as typed, what keeps it from that. */
export function useSavedToast(): (
  title: string,
  change: MailSettingsChange,
  /** Whether an emptied field still has a value, which the deployment gives. */
  reverted?: boolean,
) => void {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  return (title, { takesEffect, shadowed }, reverted = false) => {
    if (takesEffect === 'now') {
      toaster.show(
        reverted
          ? {
              type: 'info',
              title,
              description: t('pages.settings.change.reverted', {
                defaultValue:
                  'Emptied fields use the value set by the deployment.',
              }),
            }
          : { type: 'success', title },
      );
      return;
    }
    const names = shadowed.flatMap(({ variable }) =>
      variable && /^[A-Z][A-Z0-9_]*$/u.test(variable) ? [variable] : [],
    );
    toaster.show({
      type: 'warning',
      title,
      description:
        takesEffect !== 'shadowed'
          ? t('pages.settings.change.restart', {
              defaultValue: 'Takes effect after the application restarts.',
            })
          : names.length
            ? t('pages.settings.change.shadowed', {
                defaultValue:
                  'Not in use yet: the environment variable {{name}} still sets it.',
                name: [...new Set(names)].join(', '),
              })
            : t('pages.settings.change.overridden', {
                defaultValue: 'Not in use yet: the deployment still sets it.',
              }),
    });
  };
}
