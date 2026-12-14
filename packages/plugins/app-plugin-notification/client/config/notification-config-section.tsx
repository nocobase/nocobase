/**
 * The `notification` section's panel on System settings › Application configuration: the built-in channels, which
 * cannot be changed or removed here, apart from the channels that can; then the page's channel card for the others,
 * whose rows carry their type's icon, and the remaining settings. Loaded only when the section is opened.
 */
import type {
  ConfigItemView,
  ConfigNamedEntryGroupView,
  ConfigSectionComponentProps,
} from '@nocobase/app-client/config';
import { useTranslation } from '@nocobase/i18n/client';
import { BellIcon, EyeIcon, LockIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { NOTIFICATION_NAMESPACE } from '../text.js';
import { CHANNEL_ICONS } from './icons.js';
import { NOTIFICATION_CHANNELS_PATH } from './register.js';

interface Channel {
  readonly name: string;
  readonly type: string | undefined;
}

/**
 * Each channel of the group by name, with its type as it will be after any waiting restart. A channel's name is the
 * first segment after the group's path, and its type only the discriminator directly under it: a nested field of the
 * same name, such as `foo.nested.type`, belongs to channel `foo`. Reserved names are not channels.
 */
function channelsOf(
  group: ConfigNamedEntryGroupView,
  items: readonly ConfigItemView[],
): readonly Channel[] {
  const prefix = `${group.path}.`;
  const channels = new Map<string, string | undefined>();
  for (const item of items) {
    if (!item.path.startsWith(prefix)) continue;
    const rest = item.path.slice(prefix.length);
    const dot = rest.indexOf('.');
    const name = dot === -1 ? rest : rest.slice(0, dot);
    const rel = dot === -1 ? '' : rest.slice(dot + 1);
    if (!name || group.reserved.includes(name)) continue;
    if (rel === group.discriminator) {
      // A channel removed and waiting for a restart lists `pendingValue: null`: it is what it runs as until then.
      const value =
        item.pendingValue !== undefined && item.pendingValue !== null
          ? item.pendingValue
          : item.value;
      channels.set(name, typeof value === 'string' ? value : undefined);
    } else if (!channels.has(name)) channels.set(name, undefined);
  }
  return [...channels].map(([name, type]) => ({ name, type }));
}

export default function NotificationConfigSection({
  items,
  namedEntries,
  ui,
}: ConfigSectionComponentProps): ReactElement {
  const { t } = useTranslation(NOTIFICATION_NAMESPACE);
  const [viewing, setViewing] = useState<string>();
  const group = namedEntries.find(
    (candidate) => candidate.path === NOTIFICATION_CHANNELS_PATH,
  );
  const channels = group ? channelsOf(group, items) : [];
  // Built in: protected by the application, or of a type no form exists for, such as browser push.
  const builtIn = group
    ? channels.filter(
        (channel) =>
          group.protected.includes(channel.name) ||
          channel.type === undefined ||
          !Object.hasOwn(group.variants, channel.type),
      )
    : [];
  const external = channels
    .filter((channel) => !builtIn.includes(channel))
    .map((channel) => channel.name);
  return (
    <div className='space-y-3' data-notification-config-panel>
      {group && builtIn.length > 0 && (
        <section
          aria-label={t('configForms.builtIn.title')}
          className='overflow-hidden rounded-lg border'
        >
          <header className='space-y-0.5 border-b bg-muted/40 px-3 py-2 sm:px-4'>
            <h3 className='text-sm font-semibold'>
              {t('configForms.builtIn.title')}
            </h3>
            <p className='text-xs text-muted-foreground'>
              {t('configForms.builtIn.description')}
            </p>
          </header>
          <ul>
            {builtIn.map((channel) => {
              const Icon =
                (channel.type && Object.hasOwn(CHANNEL_ICONS, channel.type)
                  ? CHANNEL_ICONS[channel.type]
                  : undefined) ?? BellIcon;
              return (
                <li
                  key={channel.name}
                  data-builtin-channel={channel.name}
                  className='flex items-center gap-3 border-b px-3 py-2.5 last:border-b-0 sm:px-4'
                >
                  <span className='flex size-8 shrink-0 items-center justify-center rounded-md border bg-background'>
                    <Icon aria-hidden className='size-4' />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='flex flex-wrap items-center gap-1.5 text-sm font-medium'>
                      {channel.type
                        ? t(`channelTypes.${channel.type}`, {
                            defaultValue: channel.type,
                          })
                        : channel.name}
                      <code className='font-mono text-xs text-muted-foreground'>
                        {channel.name}
                      </code>
                    </p>
                    <p className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
                      <LockIcon aria-hidden className='size-3' />
                      {group.protected.includes(channel.name)
                        ? t('configForms.builtIn.protected')
                        : t('configForms.builtIn.plugin')}
                    </p>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    onClick={() => setViewing(channel.name)}
                  >
                    <EyeIcon aria-hidden />
                    {t('configForms.builtIn.view')}
                  </Button>
                </li>
              );
            })}
          </ul>
          <ui.EntryDialog
            group={group}
            mode='view'
            {...(viewing !== undefined ? { name: viewing } : {})}
            open={viewing !== undefined}
            onOpenChange={(open) => !open && setViewing(undefined)}
          />
        </section>
      )}
      {group && <ui.NamedEntriesCard group={group} entryNames={external} />}
      {namedEntries
        .filter((candidate) => candidate !== group)
        .map((candidate) => (
          <ui.NamedEntriesCard key={candidate.path} group={candidate} />
        ))}
      <ui.ItemList items={items} />
    </div>
  );
}
