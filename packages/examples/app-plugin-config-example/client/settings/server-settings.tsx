import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { KeyRound, Server } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import { StatusBadge } from '../components/status-badge.js';
import { Button } from '../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card.js';
import { Checkbox } from '../components/ui/checkbox.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import type {
  ProviderView,
  SettingsItemView,
  SettingsPayload,
} from './types.js';
import type { ExampleSettings } from './use-example-settings.js';

interface ServerForm {
  readonly enabled: boolean;
  readonly pageSize: string;
  readonly defaultProvider: string;
}

const EMPTY_FORM: ServerForm = {
  enabled: true,
  pageSize: '20',
  defaultProvider: '',
};

function findItem(
  settings: SettingsPayload,
  field: string,
): SettingsItemView | undefined {
  return settings.items.find((item) => item.path === `example.${field}`);
}

/** The form for the settings read, keeping `previous` where they carry no usable value. */
function formOf(settings: SettingsPayload, previous: ServerForm): ServerForm {
  const enabled = findItem(settings, 'enabled')?.value;
  const pageSize = findItem(settings, 'pageSize')?.value;
  const defaultProvider = findItem(settings, 'defaultProvider')?.value;
  return {
    enabled: typeof enabled === 'boolean' ? enabled : previous.enabled,
    pageSize:
      typeof pageSize === 'number' ? String(pageSize) : previous.pageSize,
    defaultProvider: typeof defaultProvider === 'string' ? defaultProvider : '',
  };
}

function SourceBadge({
  item,
}: {
  readonly item: SettingsItemView | undefined;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  return (
    <StatusBadge>
      {t('server.sourceBadge', { source: item?.source ?? 'defaults' })}
    </StatusBadge>
  );
}

/** The values the server resolves, editable where the configuration store may override them. */
export function ServerSettings({
  settings,
  readOnly,
  write,
}: {
  readonly settings: SettingsPayload;
  readonly readOnly: boolean;
  readonly write: ExampleSettings['write'];
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const toaster = useToaster();
  const [form, setForm] = useState(() => formOf(settings, EMPTY_FORM));
  const [apiSecret, setApiSecret] = useState('');
  const [saving, setSaving] = useState(false);
  // Every answer from the server replaces the form, without an effect.
  const [synced, setSynced] = useState(settings);
  if (synced !== settings) {
    setSynced(settings);
    setForm(formOf(settings, form));
  }
  const edit = (change: Partial<ServerForm>) =>
    setForm((current) => ({ ...current, ...change }));

  const patch = async (
    values: Readonly<Record<string, unknown>>,
    failure: string,
  ) => {
    setSaving(true);
    const saved = await write({
      path: '/example/settings',
      method: 'PATCH',
      values,
      failure,
    });
    if (saved) setApiSecret('');
    setSaving(false);
    return saved;
  };

  const save = async (): Promise<void> => {
    const pageSize = Number(form.pageSize);
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      toaster.show({ type: 'error', title: t('toasts.invalidPageSize') });
      return;
    }
    const secret = apiSecret.trim();
    const saved = await patch(
      {
        enabled: form.enabled,
        pageSize,
        defaultProvider: form.defaultProvider || null,
        ...(secret ? { apiSecret: secret } : {}),
      },
      t('toasts.saveFailed'),
    );
    if (saved)
      toaster.show({
        type: 'success',
        title: t('toasts.saved'),
        description:
          saved.hint ??
          t('toasts.savedDescription', { mode: saved.takesEffect }),
      });
  };

  const resetSecret = async (): Promise<void> => {
    if (await patch({ apiSecret: null }, t('toasts.clearFailed')))
      toaster.show({ type: 'success', title: t('toasts.secretCleared') });
  };

  const enabledItem = findItem(settings, 'enabled');
  const pageSizeItem = findItem(settings, 'pageSize');
  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Server className='size-4 shrink-0 text-primary' />
          <h2>{t('server.title')}</h2>
        </CardTitle>
        <CardAction>
          <StatusBadge>
            {t('server.revision', { rev: settings.revision.slice(0, 8) })}
          </StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className='flex-1 space-y-4'>
        <RequestTimeout settings={settings} />
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <Label>
            <Checkbox
              checked={form.enabled}
              disabled={readOnly || !enabledItem?.editable}
              onCheckedChange={(enabled) => edit({ enabled })}
            />
            {t('server.enabledLabel')}
          </Label>
          <div className='flex items-center gap-1.5'>
            <StatusBadge tone='info'>{t('server.publicLive')}</StatusBadge>
            <SourceBadge item={enabledItem} />
          </div>
        </div>
        <div className='space-y-2'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <Label htmlFor='example-page-size'>
              {t('server.pageSizeLabel')}
            </Label>
            <SourceBadge item={pageSizeItem} />
          </div>
          <Input
            id='example-page-size'
            type='number'
            min={1}
            max={100}
            step={1}
            value={form.pageSize}
            disabled={readOnly || !pageSizeItem?.editable}
            onChange={(event) => edit({ pageSize: event.target.value })}
          />
        </div>
        <ApiSecretField
          item={findItem(settings, 'apiSecret')}
          stored={settings.runtime.hasApiSecret}
          value={apiSecret}
          readOnly={readOnly}
          saving={saving}
          onChange={setApiSecret}
          onReset={() => void resetSecret()}
        />
        <DefaultProviderField
          providers={settings.providers}
          value={form.defaultProvider}
          disabled={
            readOnly || !findItem(settings, 'defaultProvider')?.editable
          }
          onChange={(defaultProvider) => edit({ defaultProvider })}
        />
      </CardContent>
      <CardFooter className='justify-end'>
        <Button
          type='button'
          disabled={readOnly || saving}
          onClick={() => void save()}
        >
          {saving ? t('server.saving') : t('server.save')}
        </Button>
      </CardFooter>
    </Card>
  );
}

function RequestTimeout({
  settings,
}: {
  readonly settings: SettingsPayload;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const item = findItem(settings, 'timeoutMs');
  return (
    <div className='rounded-lg border bg-muted/40 p-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='text-sm font-medium'>{t('server.timeoutLabel')}</span>
        <div className='flex items-center gap-1.5'>
          <SourceBadge item={item} />
          <StatusBadge tone='warning'>
            {t('server.restartRequired')}
          </StatusBadge>
        </div>
      </div>
      <p className='mt-1 font-mono text-sm'>
        {typeof item?.value === 'number'
          ? item.value
          : settings.runtime.timeoutMs}{' '}
        ms
      </p>
    </div>
  );
}

function ApiSecretField({
  item,
  stored,
  value,
  readOnly,
  saving,
  onChange,
  onReset,
}: {
  readonly item: SettingsItemView | undefined;
  /** Whether a secret is set; its value never reaches the browser. */
  readonly stored: boolean;
  readonly value: string;
  readonly readOnly: boolean;
  readonly saving: boolean;
  readonly onChange: (value: string) => void;
  readonly onReset: () => void;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  return (
    <div className='space-y-2'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Label htmlFor='example-api-secret'>
          <KeyRound className='size-3.5 text-muted-foreground' />
          {t('server.apiSecretLabel')}
        </Label>
        <StatusBadge>{t('server.serverSecret')}</StatusBadge>
      </div>
      <div className='flex gap-2'>
        <Input
          id='example-api-secret'
          type='password'
          className='flex-1'
          placeholder={
            stored
              ? t('server.apiSecretRedacted')
              : t('server.apiSecretPlaceholder')
          }
          value={value}
          disabled={readOnly || !item?.editable}
          onChange={(event) => onChange(event.target.value)}
        />
        {item?.actions.includes('reset') ? (
          <Button
            type='button'
            variant='outline'
            disabled={readOnly || saving}
            onClick={onReset}
          >
            {t('server.reset')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function DefaultProviderField({
  providers,
  value,
  disabled,
  onChange,
}: {
  readonly providers: readonly ProviderView[];
  /** Empty for none. */
  readonly value: string;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const options = [
    { value: '', label: t('server.defaultProviderNone') },
    ...providers.map(({ name, variant }) => ({
      value: name,
      label: `${name} (${variant ?? 'unknown'})`,
    })),
  ];
  return (
    <div className='space-y-2'>
      <Label htmlFor='example-default-provider'>
        {t('server.defaultProviderLabel')}
      </Label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next ?? '')}
      >
        <SelectTrigger id='example-default-provider' className='w-full'>
          <SelectValue>
            {options.find((option) => option.value === value)?.label ?? value}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
