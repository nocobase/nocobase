import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import type { MailSettingsOverview } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { RUNTIME_ENVIRONMENT_VARIABLES, type RuntimeGroup } from './model.js';

/** One group of the runtime settings under its name. */
export function RuntimeSection({
  group,
  action,
  children,
}: {
  readonly group: RuntimeGroup;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <section
      className='overflow-hidden rounded-lg border'
      data-slot='mail-runtime-group'
    >
      <header className='flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-2.5'>
        <h2 className='text-sm font-semibold'>
          {t(`pages.settings.runtime.groups.${group}`, { defaultValue: group })}
        </h2>
        {action}
      </header>
      <dl className='divide-y'>{children}</dl>
    </section>
  );
}

/** A setting's name and what it does, with its value or input beside them. */
export function RuntimeRow({
  label,
  explained = true,
  htmlFor,
  setting,
  settingKey,
  locked = false,
  children,
}: {
  /** The locale key of its name under `pages.settings.runtime`; the explanation's ends in `Effect`. */
  readonly label: string;
  readonly explained?: boolean;
  /** The input's id. The explanation's is the same with `-effect`. */
  readonly htmlFor?: string;
  /** The setting behind it, to say so when an environment variable keeps it from being changed. */
  readonly setting: MailSettingsOverview['runtime'][keyof typeof RUNTIME_ENVIRONMENT_VARIABLES];
  readonly settingKey: keyof typeof RUNTIME_ENVIRONMENT_VARIABLES;
  /** Whether its input cannot be changed here, which is then explained unless an environment variable says why. */
  readonly locked?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const name = t(`pages.settings.runtime.${label}`, { defaultValue: label });
  return (
    <div
      className='grid gap-2 px-4 py-3 text-sm md:grid-cols-2 md:gap-6'
      data-slot='mail-runtime-row'
    >
      <dt>
        {htmlFor ? (
          <label className='font-medium' htmlFor={htmlFor}>
            {name}
          </label>
        ) : (
          <p className='font-medium'>{name}</p>
        )}
        {explained ? (
          <p
            className='mt-0.5 text-muted-foreground'
            id={htmlFor && `${htmlFor}-effect`}
          >
            {t(`pages.settings.runtime.${label}Effect`, { defaultValue: '' })}
          </p>
        ) : null}
      </dt>
      <dd className='grid min-w-0 content-start justify-items-start gap-1.5'>
        {children}
        {setting.source === 'environment' ? (
          <span className='text-muted-foreground'>
            {t('pages.settings.runtime.setByEnvironment', {
              defaultValue: 'Set by the environment variable {{name}}',
              name:
                setting.variable ?? RUNTIME_ENVIRONMENT_VARIABLES[settingKey],
            })}
          </span>
        ) : locked ? (
          <span className='text-muted-foreground'>
            {t('pages.settings.locked', {
              defaultValue:
                'Set by the deployment, so it can only be changed in its configuration.',
            })}
          </span>
        ) : null}
      </dd>
    </div>
  );
}
