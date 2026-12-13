import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Input } from '../../components/ui/input.js';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '../../components/ui/tabs.js';
import { useText } from '../../hooks/use-vocabulary.js';
import {
  useAgentActions,
  type AgentActionOption,
} from '../../lib/action-catalog.js';

const sections = ['app', 'portals', 'settings'] as const;
type Section = (typeof sections)[number];

function section({ surface = 'app' }: AgentActionOption): Section {
  return surface === 'app' || surface === 'settings' ? surface : 'portals';
}

export function AgentActionEditor({
  value,
  onChange,
  disabled,
}: {
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly disabled: boolean;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const text = useText();
  const options = useAgentActions();
  const [tab, setTab] = useState<Section>('app');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [portal, setPortal] = useState('');
  const selected = new Set(value);
  const available = (options ?? []).filter((item) => item.grantable !== false);
  const hidden = (options ?? []).filter((item) => item.grantable === false);
  const current = available.filter((item) => section(item) === tab);
  const portals = [...new Set(current.map((item) => item.surface ?? ''))];
  const active = portals.includes(portal) ? portal : portals[0];
  const groupName = (item: AgentActionOption) =>
    text(item.groupTitle, item.groupTitle?.key || item.group);
  const actionName = (item: AgentActionOption) =>
    text(item.title, item.title?.key || item.key.split('/').pop() || item.key);
  function update(matches: (item: AgentActionOption) => boolean) {
    onChange(available.filter(matches).map((item) => item.key));
  }
  function preset(read: boolean) {
    update((item) =>
      section(item) !== 'settings'
        ? selected.has(item.key)
        : read && !item.risk && /\/(read|view)$/.test(item.key),
    );
  }
  const groups = new Map<string, AgentActionOption[]>();
  for (const item of current) {
    if (tab === 'portals' && item.surface !== active) continue;
    if (filter === 'granted' && !selected.has(item.key)) continue;
    if (filter === 'risk' && !item.risk) continue;
    if (
      ![item.key, groupName(item), actionName(item)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
      continue;
    const group = groups.get(item.group) ?? [];
    group.push(item);
    groups.set(item.group, group);
  }
  return (
    <section
      aria-label={t('actionEditor.title')}
      className='grid min-w-0 gap-3 text-sm'
    >
      <div>
        <h3 className='font-medium'>{t('actionEditor.title')}</h3>
        <p className='mt-1 text-sm text-muted-foreground'>
          {t('actionEditor.hint')}
        </p>
      </div>
      <Tabs
        value={tab}
        onValueChange={(key) => {
          setTab(key as Section);
          setQuery('');
          setFilter('all');
        }}
      >
        <TabsList
          variant='line'
          className='w-full border-b group-data-horizontal/tabs:h-auto max-sm:grid max-sm:min-h-16 max-sm:grid-cols-3'
        >
          {sections.map((id) => (
            <TabsTrigger
              className='h-auto min-w-0 px-1 text-xs whitespace-normal max-sm:min-h-14 max-sm:flex-col max-sm:gap-0.5 max-sm:after:hidden max-sm:data-active:bg-muted! sm:text-sm'
              key={id}
              value={id}
            >
              {t('actionEditor.' + id)}{' '}
              <span className='rounded bg-muted px-1.5 text-xs tabular-nums'>
                {
                  available.filter(
                    (item) => section(item) === id && selected.has(item.key),
                  ).length
                }
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab} className='grid min-w-0 gap-3 pt-2'>
          {tab === 'portals' && portals.length > 0 && (
            <div className='flex flex-wrap gap-2'>
              {portals.map((id) => (
                <Button
                  key={id}
                  type='button'
                  size='sm'
                  variant={id === active ? 'secondary' : 'outline'}
                  aria-pressed={id === active}
                  onClick={() => setPortal(id)}
                >
                  {id}
                </Button>
              ))}
            </div>
          )}
          {tab === 'settings' && (
            <div className='grid gap-2 rounded-lg border bg-muted/40 p-3'>
              <p className='text-sm'>{t('actionEditor.optIn')}</p>
              {!disabled && (
                <div className='flex flex-wrap gap-2'>
                  <Button
                    type='button'
                    size='sm'
                    disabled={!current.length}
                    onClick={() => preset(true)}
                  >
                    {t('actionEditor.preset')}
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    disabled={!current.some((item) => selected.has(item.key))}
                    onClick={() => preset(false)}
                  >
                    {t('actionEditor.clear')}
                  </Button>
                </div>
              )}
            </div>
          )}
          {current.length > 0 && (
            <div className='flex flex-wrap items-center gap-1'>
              {(['all', 'granted', 'risk'] as const).map((id) => (
                <Button
                  type='button'
                  size='sm'
                  key={id}
                  variant={filter === id ? 'secondary' : 'ghost'}
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {t('actionEditor.' + id)}
                </Button>
              ))}
              <Input
                type='search'
                aria-label={t('actionEditor.search')}
                placeholder={t('actionEditor.search')}
                className='ml-auto h-8 min-w-28 flex-1 sm:max-w-48'
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )}
          <div className='divide-y rounded-lg border'>
            {[...groups].map(([id, items]) => (
              <div
                key={id}
                className='grid items-center gap-2 px-3 py-2 sm:grid-cols-[10rem_1fr]'
              >
                <span className='font-medium wrap-anywhere'>
                  {groupName(items[0])}
                </span>
                <div className='flex flex-wrap gap-2'>
                  {items.map((item) => (
                    <label
                      className='flex items-center gap-2 rounded-md border px-2 py-1 has-checked:bg-muted/60'
                      key={item.key}
                      title={text(item.description, item.key)}
                    >
                      <Checkbox
                        disabled={disabled}
                        checked={selected.has(item.key)}
                        onCheckedChange={(checked) =>
                          update((other) =>
                            other.key === item.key
                              ? checked
                              : selected.has(other.key),
                          )
                        }
                      />
                      {actionName(item)}
                      {item.risk && (
                        <span className='text-xs text-destructive'>
                          {t('actionEditor.risk')}
                        </span>
                      )}
                      {item.defaultOn && (
                        <span className='text-xs text-muted-foreground'>
                          {t('actionEditor.default')}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {groups.size === 0 && (
              <p className='p-4 text-center text-muted-foreground'>
                {options ? t('actionEditor.empty') : t('actions.loading')}
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
      {hidden.length > 0 && (
        <details className='text-muted-foreground'>
          <summary className='cursor-pointer'>
            {t('actionEditor.hidden')} ({hidden.length})
          </summary>
          <ul className='mt-2 grid gap-1'>
            {hidden.map((item) => (
              <li className='wrap-anywhere' key={item.key}>
                {groupName(item)} · {actionName(item)}{' '}
                <code className='text-xs'>{item.key}</code>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
