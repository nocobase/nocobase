import { ListEmpty, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactElement } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import { StatusBadge } from '../components/status-badge.js';
import { Button } from '../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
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
import type { ProviderView, SettingsPayload } from './types.js';
import type { ExampleSettings } from './use-example-settings.js';

const PROVIDER_TYPES = ['local', 'http'] as const;

interface ProviderForm {
  readonly name: string;
  readonly type: (typeof PROVIDER_TYPES)[number];
  readonly endpoint: string;
  readonly prefix: string;
  readonly apiKey: string;
  readonly enabled: boolean;
}

const INITIAL_FORM: ProviderForm = {
  name: 'primary',
  type: 'local',
  endpoint: 'https://api.example.com/items',
  prefix: 'app_',
  apiKey: '',
  enabled: true,
};

/** What a save sends: only the fields of the chosen type, and the optional ones only when filled in. */
function providerValues(form: ProviderForm): Record<string, unknown> {
  const { type, enabled } = form;
  if (type === 'local') {
    const prefix = form.prefix.trim();
    return { type, enabled, ...(prefix ? { prefix } : {}) };
  }
  const apiKey = form.apiKey.trim();
  return {
    type,
    enabled,
    endpoint: form.endpoint.trim(),
    ...(apiKey ? { apiKey } : {}),
  };
}

/** The providers of the group, and a form that creates one or updates the one of that name. */
export function NamedProviders({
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
  const [form, setForm] = useState(INITIAL_FORM);
  const [busy, setBusy] = useState(false);
  const edit = (change: Partial<ProviderForm>) =>
    setForm((current) => ({ ...current, ...change }));

  const save = async (): Promise<void> => {
    const name = form.name.trim();
    if (!name) {
      toaster.show({ type: 'error', title: t('toasts.missingProviderName') });
      return;
    }
    setBusy(true);
    const saved = await write({
      path: `/example/providers/${encodeURIComponent(name)}`,
      method: 'PUT',
      values: providerValues(form),
      failure: t('toasts.providerSaveFailed', { name }),
    });
    if (saved) {
      edit({ apiKey: '' });
      toaster.show({
        type: 'success',
        title: t('toasts.providerSaved', { name }),
      });
    }
    setBusy(false);
  };

  const remove = async (name: string): Promise<void> => {
    setBusy(true);
    const saved = await write({
      path: `/example/providers/${encodeURIComponent(name)}`,
      method: 'DELETE',
      failure: t('toasts.providerDeleteFailed', { name }),
    });
    if (saved)
      toaster.show({
        type: 'success',
        title: t('toasts.providerDeleted', { name }),
      });
    setBusy(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('providers.title')}</h2>
        </CardTitle>
        <CardAction>
          <StatusBadge>
            {t('providers.activeCount', {
              count: settings.runtime.activeProviders.length,
            })}
          </StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className='space-y-4'>
        {settings.providers.length === 0 ? (
          <ListEmpty density='inline' title={t('providers.empty')} />
        ) : (
          <div className='divide-y rounded-lg border'>
            {settings.providers.map((provider) => (
              <ProviderRow
                key={provider.name}
                provider={provider}
                disabled={readOnly || busy || !provider.deletable}
                onDelete={() => void remove(provider.name)}
              />
            ))}
          </div>
        )}
        <ProviderEditor
          form={form}
          disabled={readOnly || busy}
          onEdit={edit}
          onSave={() => void save()}
        />
      </CardContent>
    </Card>
  );
}

function ProviderRow({
  provider,
  disabled,
  onDelete,
}: {
  readonly provider: ProviderView;
  readonly disabled: boolean;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 p-3'>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='font-mono text-sm font-medium'>{provider.name}</span>
        <StatusBadge tone='info'>{provider.variant ?? 'unknown'}</StatusBadge>
        {provider.hasSecret ? (
          <StatusBadge>{t('providers.secretBadge')}</StatusBadge>
        ) : null}
      </div>
      <Button
        type='button'
        variant='destructive'
        size='sm'
        disabled={disabled}
        onClick={onDelete}
      >
        <Trash2 />
        {t('providers.delete')}
      </Button>
    </div>
  );
}

function TextField({
  label,
  ...props
}: ComponentProps<typeof Input> & { readonly label: string }): ReactElement {
  const id = useId();
  return (
    <div className='space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}

function ProviderEditor({
  form,
  disabled,
  onEdit,
  onSave,
}: {
  readonly form: ProviderForm;
  readonly disabled: boolean;
  readonly onEdit: (change: Partial<ProviderForm>) => void;
  readonly onSave: () => void;
}): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const typeId = useId();
  return (
    <div className='grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-4'>
      <TextField
        label={t('providers.nameLabel')}
        type='text'
        value={form.name}
        disabled={disabled}
        onChange={(event) => onEdit({ name: event.target.value })}
      />
      <div className='space-y-2'>
        <Label htmlFor={typeId}>{t('providers.typeLabel')}</Label>
        <Select
          value={form.type}
          disabled={disabled}
          onValueChange={(type) => onEdit({ type: type ?? 'local' })}
        >
          <SelectTrigger id={typeId} className='w-full'>
            <SelectValue>{form.type}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PROVIDER_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {form.type === 'local' ? (
        <TextField
          label={t('providers.prefixLabel')}
          type='text'
          value={form.prefix}
          disabled={disabled}
          onChange={(event) => onEdit({ prefix: event.target.value })}
        />
      ) : (
        <>
          <TextField
            label={t('providers.endpointLabel')}
            type='url'
            value={form.endpoint}
            disabled={disabled}
            onChange={(event) => onEdit({ endpoint: event.target.value })}
          />
          <TextField
            label={t('providers.apiKeyLabel')}
            type='password'
            value={form.apiKey}
            disabled={disabled}
            onChange={(event) => onEdit({ apiKey: event.target.value })}
          />
        </>
      )}
      <div className='flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-4'>
        <Label>
          <Checkbox
            checked={form.enabled}
            disabled={disabled}
            onCheckedChange={(enabled) => onEdit({ enabled })}
          />
          {t('providers.enabledLabel')}
        </Label>
        <Button type='button' disabled={disabled} onClick={onSave}>
          <Plus />
          {t('providers.saveProvider')}
        </Button>
      </div>
    </div>
  );
}
