import {
  ApiClientError,
  errorToastOptions,
  useApiClient,
  useService,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  KeyRound,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import type { ExampleClientItem } from '../config.js';
import { exampleClientSettingsToken } from '../service-provider.js';

interface SettingsItemView {
  readonly path: string;
  readonly value: unknown;
  readonly source: string;
  readonly editable: boolean;
  readonly readonlyReason?: string;
  readonly shadowedBy?: string;
  readonly actions: readonly ('set' | 'reset')[];
}

interface ProviderView {
  readonly name: string;
  readonly path: string;
  readonly variant?: string;
  readonly inDeployment: boolean;
  readonly stored: boolean;
  readonly protected: boolean;
  readonly editable: boolean;
  readonly readonlyReason?: string;
  readonly deletable: boolean;
  readonly endpoint?: string;
  readonly prefix?: string;
  readonly enabled?: boolean;
  readonly hasSecret: boolean;
}

interface RuntimeSnapshotView {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly defaultProvider?: string;
  readonly hasApiSecret: boolean;
  readonly activeProviders: readonly string[];
}

interface SettingsPayload {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly storeName: string;
  readonly canManage: boolean;
  readonly items: readonly SettingsItemView[];
  readonly providers: readonly ProviderView[];
  readonly runtime: RuntimeSnapshotView;
}

interface ExamplePreviewResponse {
  readonly query: string;
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly timeoutMs: number;
  readonly provider: string;
  readonly totalMatched: number;
  readonly items: readonly ExampleClientItem[];
}

function findItem(
  items: readonly SettingsItemView[],
  path: string,
): SettingsItemView | undefined {
  return items.find((item) => item.path === path);
}

function Badge({
  children,
  tone = 'neutral',
}: {
  readonly children: string;
  readonly tone?: 'neutral' | 'primary' | 'warning';
}): ReactElement {
  const toneClass =
    tone === 'primary'
      ? 'bg-primary/10 text-primary border-primary/20'
      : tone === 'warning'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
        : 'bg-muted text-muted-foreground border-border';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}

export default function ExampleSettingsPage(): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const api = useApiClient();
  const toaster = useToaster();
  const clientExample = useService(exampleClientSettingsToken);

  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [activeTab, setActiveTab] = useState<'basic' | 'providers'>('basic');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [enabled, setEnabled] = useState(true);
  const [pageSize, setPageSize] = useState('20');
  const [apiSecret, setApiSecret] = useState('');
  const [defaultProvider, setDefaultProvider] = useState('');

  const [providerName, setProviderName] = useState('primary');
  const [providerType, setProviderType] = useState<'local' | 'http'>('local');
  const [providerEndpoint, setProviderEndpoint] = useState(
    'https://api.example.com/items',
  );
  const [providerPrefix, setProviderPrefix] = useState('app_');
  const [providerApiKey, setProviderApiKey] = useState('');
  const [providerEnabled, setProviderEnabled] = useState(true);
  const [providerBusy, setProviderBusy] = useState(false);

  const [previewQuery, setPreviewQuery] = useState('alpha');
  const [previewResult, setPreviewResult] =
    useState<ExamplePreviewResponse | null>(null);
  const [previewHint, setPreviewHint] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const syncForm = useCallback((data: SettingsPayload): void => {
    setSettings(data);
    const enabledItem = findItem(data.items, 'example.enabled');
    const pageSizeItem = findItem(data.items, 'example.pageSize');
    const defaultProviderItem = findItem(data.items, 'example.defaultProvider');
    if (typeof enabledItem?.value === 'boolean') {
      setEnabled(enabledItem.value);
    }
    if (typeof pageSizeItem?.value === 'number') {
      setPageSize(String(pageSizeItem.value));
    }
    setDefaultProvider(
      typeof defaultProviderItem?.value === 'string'
        ? defaultProviderItem.value
        : '',
    );
  }, []);

  const showError = useCallback(
    (error: unknown, fallback: string): void => {
      toaster.show({
        type: 'error',
        title: error instanceof ApiClientError ? error.message : fallback,
        ...errorToastOptions(error),
      });
    },
    [toaster],
  );

  const refreshSettings = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await api.request<{ data: SettingsPayload }>({
        path: '/example/settings',
        method: 'GET',
      });
      syncForm(response.data);
    } catch (error) {
      showError(error, t('page.loadError'));
    } finally {
      setLoading(false);
    }
  }, [api, showError, syncForm, t]);

  useEffect(() => {
    let active = true;
    void api
      .request<{ data: SettingsPayload }>({
        path: '/example/settings',
        method: 'GET',
      })
      .then((response) => {
        if (!active) return;
        syncForm(response.data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        showError(error, t('page.loadError'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, showError, syncForm, t]);

  const handleSaveSettings = async (): Promise<void> => {
    if (!settings) return;
    const parsedPageSize = Number(pageSize);
    if (
      !Number.isInteger(parsedPageSize) ||
      parsedPageSize < 1 ||
      parsedPageSize > 100
    ) {
      toaster.show({ type: 'error', title: t('toasts.invalidPageSize') });
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        revision: settings.revision,
        enabled,
        pageSize: parsedPageSize,
        defaultProvider: defaultProvider === '' ? null : defaultProvider,
      };
      if (apiSecret.trim().length > 0) {
        payload.apiSecret = apiSecret.trim();
      }
      const response = await api.request<{
        data: SettingsPayload & { takesEffect: string; hint?: string };
      }>({
        path: '/example/settings',
        method: 'PATCH',
        json: payload,
      });
      syncForm(response.data);
      setApiSecret('');
      toaster.show({
        type: 'success',
        title: t('toasts.saved'),
        description:
          response.data.hint ??
          t('toasts.savedDescription', { mode: response.data.takesEffect }),
      });
    } catch (error) {
      showError(error, t('toasts.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetSecret = async (): Promise<void> => {
    if (!settings) return;
    setSaving(true);
    try {
      const response = await api.request<{ data: SettingsPayload }>({
        path: '/example/settings',
        method: 'PATCH',
        json: { revision: settings.revision, apiSecret: null },
      });
      syncForm(response.data);
      setApiSecret('');
      toaster.show({ type: 'success', title: t('toasts.secretCleared') });
    } catch (error) {
      showError(error, t('toasts.clearFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleUpsertProvider = async (): Promise<void> => {
    if (!settings) return;
    const trimmedName = providerName.trim();
    if (!trimmedName) {
      toaster.show({ type: 'error', title: t('toasts.missingProviderName') });
      return;
    }
    setProviderBusy(true);
    try {
      const body =
        providerType === 'local'
          ? {
              revision: settings.revision,
              type: 'local' as const,
              enabled: providerEnabled,
              ...(providerPrefix.trim()
                ? { prefix: providerPrefix.trim() }
                : {}),
            }
          : {
              revision: settings.revision,
              type: 'http' as const,
              enabled: providerEnabled,
              endpoint: providerEndpoint.trim(),
              ...(providerApiKey.trim()
                ? { apiKey: providerApiKey.trim() }
                : {}),
            };
      const response = await api.request<{ data: SettingsPayload }>({
        path: `/example/providers/${encodeURIComponent(trimmedName)}`,
        method: 'PUT',
        json: body,
      });
      syncForm(response.data);
      setProviderApiKey('');
      toaster.show({
        type: 'success',
        title: t('toasts.providerSaved', { name: trimmedName }),
      });
    } catch (error) {
      showError(error, t('toasts.providerSaveFailed', { name: trimmedName }));
    } finally {
      setProviderBusy(false);
    }
  };

  const handleDeleteProvider = async (name: string): Promise<void> => {
    if (!settings) return;
    setProviderBusy(true);
    try {
      const response = await api.request<{ data: SettingsPayload }>({
        path: `/example/providers/${encodeURIComponent(name)}`,
        method: 'DELETE',
        json: { revision: settings.revision },
      });
      syncForm(response.data);
      toaster.show({
        type: 'success',
        title: t('toasts.providerDeleted', { name }),
      });
    } catch (error) {
      showError(error, t('toasts.providerDeleteFailed', { name }));
    } finally {
      setProviderBusy(false);
    }
  };

  const runPreview = async (queryOverride?: string): Promise<void> => {
    const query = queryOverride ?? previewQuery;
    if (queryOverride !== undefined) setPreviewQuery(queryOverride);
    if (!clientExample.canRunQuery(query)) {
      setPreviewHint(
        t('client.minLengthError', { count: clientExample.minQueryLength }),
      );
      setPreviewResult(null);
      return;
    }
    setPreviewHint(null);
    setPreviewLoading(true);
    try {
      const response = await api.request<{ data: ExamplePreviewResponse }>({
        path: '/example/preview',
        method: 'POST',
        json: { query },
      });
      setPreviewResult(response.data);
    } catch (error) {
      showError(error, t('toasts.previewFailed'));
    } finally {
      setPreviewLoading(false);
    }
  };

  if (loading && !settings) {
    return (
      <div className='mx-auto max-w-5xl p-6 text-sm text-muted-foreground'>
        {t('page.loading')}
      </div>
    );
  }

  if (!settings) {
    return (
      <div className='mx-auto max-w-5xl p-6 text-sm text-destructive'>
        {t('page.loadError')}
      </div>
    );
  }

  const readOnly = !settings.storeEnabled || !settings.canManage;
  const timeoutItem = findItem(settings.items, 'example.timeoutMs');
  const enabledItem = findItem(settings.items, 'example.enabled');
  const pageSizeItem = findItem(settings.items, 'example.pageSize');
  const secretItem = findItem(settings.items, 'example.apiSecret');
  const defaultProviderItem = findItem(
    settings.items,
    'example.defaultProvider',
  );

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-6 p-6'>
      <header className='flex flex-wrap items-start justify-between gap-4'>
        <div className='max-w-2xl space-y-1'>
          <div className='flex items-center gap-2'>
            <SlidersHorizontal className='size-5 text-primary' />
            <h1 className='text-2xl font-semibold tracking-tight'>
              {t('page.title')}
            </h1>
          </div>
          <p className='text-sm text-muted-foreground'>{t('page.subtitle')}</p>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <Badge tone={settings.storeEnabled ? 'primary' : 'warning'}>
            {t('page.storeBadge', { name: settings.storeName })}
          </Badge>
          <button
            type='button'
            onClick={() => void refreshSettings()}
            className='inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-muted'
          >
            <RefreshCw className='size-3.5' />
            {t('page.refresh')}
          </button>
        </div>
      </header>

      {!settings.storeEnabled ? (
        <div
          role='status'
          className='flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm'
        >
          <ShieldAlert className='mt-0.5 size-4 shrink-0 text-amber-600' />
          <div>
            {t('page.storeDisabledNotice', { name: settings.storeName })}
          </div>
        </div>
      ) : null}

      <div
        role='tablist'
        className='flex items-center gap-6 border-b border-border'
      >
        <button
          type='button'
          role='tab'
          aria-selected={activeTab === 'basic'}
          onClick={() => setActiveTab('basic')}
          className={`relative pb-2.5 text-sm font-medium transition-colors ${
            activeTab === 'basic'
              ? 'text-foreground after:absolute after:inset-x-0 after:bottom-[-1px] after:h-0.5 after:bg-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('page.tabs.basic')}
        </button>
        <button
          type='button'
          role='tab'
          aria-selected={activeTab === 'providers'}
          onClick={() => setActiveTab('providers')}
          className={`relative inline-flex items-center gap-2 pb-2.5 text-sm font-medium transition-colors ${
            activeTab === 'providers'
              ? 'text-foreground after:absolute after:inset-x-0 after:bottom-[-1px] after:h-0.5 after:bg-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <span>{t('page.tabs.providers')}</span>
          <span className='rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground'>
            {settings.providers.length}
          </span>
        </button>
      </div>

      {activeTab === 'basic' ? (
        <div className='grid gap-6 lg:grid-cols-2'>
          <section className='flex flex-col gap-4 rounded-xl border border-border bg-card p-5'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <Server className='size-4 shrink-0 text-primary' />
                <h2 className='text-base font-semibold'>{t('server.title')}</h2>
              </div>
              <Badge>
                {t('server.revision', { rev: settings.revision.slice(0, 8) })}
              </Badge>
            </div>

            <div className='space-y-4'>
              <div className='rounded-lg border border-border bg-muted/40 p-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <span className='text-sm font-medium'>
                    {t('server.timeoutLabel')}
                  </span>
                  <div className='flex items-center gap-1.5'>
                    <Badge>
                      {t('server.sourceBadge', {
                        source: timeoutItem?.source ?? 'defaults',
                      })}
                    </Badge>
                    <Badge tone='warning'>{t('server.restartRequired')}</Badge>
                  </div>
                </div>
                <p className='mt-1 font-mono text-sm'>
                  {typeof timeoutItem?.value === 'number'
                    ? timeoutItem.value
                    : settings.runtime.timeoutMs}{' '}
                  ms
                </p>
              </div>

              <div className='flex flex-wrap items-center justify-between gap-2'>
                <label className='flex items-center gap-2 text-sm font-medium'>
                  <input
                    type='checkbox'
                    checked={enabled}
                    disabled={readOnly || !enabledItem?.editable}
                    onChange={(event) => setEnabled(event.target.checked)}
                    className='size-4 rounded border-border'
                  />
                  {t('server.enabledLabel')}
                </label>
                <div className='flex items-center gap-1.5'>
                  <Badge tone='primary'>{t('server.publicLive')}</Badge>
                  <Badge>
                    {t('server.sourceBadge', {
                      source: enabledItem?.source ?? 'defaults',
                    })}
                  </Badge>
                </div>
              </div>

              <div className='space-y-1.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <label
                    htmlFor='example-page-size'
                    className='text-sm font-medium'
                  >
                    {t('server.pageSizeLabel')}
                  </label>
                  <Badge>
                    {t('server.sourceBadge', {
                      source: pageSizeItem?.source ?? 'defaults',
                    })}
                  </Badge>
                </div>
                <input
                  id='example-page-size'
                  type='number'
                  min={1}
                  max={100}
                  step={1}
                  value={pageSize}
                  disabled={readOnly || !pageSizeItem?.editable}
                  onChange={(event) => setPageSize(event.target.value)}
                  className='w-full rounded-lg border border-input bg-background px-3 py-2 text-sm'
                />
              </div>

              <div className='space-y-1.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <label
                    htmlFor='example-api-secret'
                    className='flex items-center gap-1.5 text-sm font-medium'
                  >
                    <KeyRound className='size-3.5 text-muted-foreground' />
                    {t('server.apiSecretLabel')}
                  </label>
                  <Badge>{t('server.serverSecret')}</Badge>
                </div>
                <div className='flex gap-2'>
                  <input
                    id='example-api-secret'
                    type='password'
                    placeholder={
                      settings.runtime.hasApiSecret
                        ? t('server.apiSecretRedacted')
                        : t('server.apiSecretPlaceholder')
                    }
                    value={apiSecret}
                    disabled={readOnly || !secretItem?.editable}
                    onChange={(event) => setApiSecret(event.target.value)}
                    className='flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm'
                  />
                  {secretItem?.actions.includes('reset') ? (
                    <button
                      type='button'
                      disabled={readOnly || saving}
                      onClick={() => void handleResetSecret()}
                      className='rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-50'
                    >
                      {t('server.reset')}
                    </button>
                  ) : null}
                </div>
              </div>

              <div className='space-y-1.5'>
                <label
                  htmlFor='example-default-provider'
                  className='text-sm font-medium'
                >
                  {t('server.defaultProviderLabel')}
                </label>
                <select
                  id='example-default-provider'
                  value={defaultProvider}
                  disabled={readOnly || !defaultProviderItem?.editable}
                  onChange={(event) => setDefaultProvider(event.target.value)}
                  className='w-full rounded-lg border border-input bg-background px-3 py-2 text-sm'
                >
                  <option value=''>{t('server.defaultProviderNone')}</option>
                  {settings.providers.map((provider) => (
                    <option key={provider.name} value={provider.name}>
                      {`${provider.name} (${provider.variant ?? 'unknown'})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className='mt-auto flex items-center justify-end border-t border-border pt-4'>
              <button
                type='button'
                disabled={readOnly || saving}
                onClick={() => void handleSaveSettings()}
                className='rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50'
              >
                {saving ? t('server.saving') : t('server.save')}
              </button>
            </div>
          </section>

          <section className='flex flex-col gap-4 rounded-xl border border-border bg-card p-5'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-base font-semibold'>{t('client.title')}</h2>
              <Badge
                tone={clientExample.hasCustomFormatter ? 'primary' : 'neutral'}
              >
                {clientExample.hasCustomFormatter
                  ? t('client.customFormatter')
                  : t('client.defaultFormatter')}
              </Badge>
            </div>

            <div className='grid grid-cols-2 gap-3 text-sm'>
              <div className='rounded-lg border border-border bg-muted/30 p-3'>
                <div className='text-xs text-muted-foreground'>
                  {t('client.publicSection')}
                </div>
                <dl className='mt-1.5 space-y-1 font-mono text-xs'>
                  <div className='flex justify-between'>
                    <dt>example.enabled</dt>
                    <dd>{String(clientExample.enabled)}</dd>
                  </div>
                  <div className='flex justify-between'>
                    <dt>example.pageSize</dt>
                    <dd>{String(clientExample.pageSize)}</dd>
                  </div>
                </dl>
              </div>
              <div className='rounded-lg border border-border bg-muted/30 p-3'>
                <div className='text-xs text-muted-foreground'>
                  {t('client.clientSection')}
                </div>
                <dl className='mt-1.5 space-y-1 font-mono text-xs'>
                  <div className='flex justify-between'>
                    <dt>labelPrefix</dt>
                    <dd>{clientExample.labelPrefix}</dd>
                  </div>
                  <div className='flex justify-between'>
                    <dt>minQueryLength</dt>
                    <dd>{String(clientExample.minQueryLength)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className='flex flex-1 flex-col gap-3 rounded-lg border border-border p-3.5'>
              <div className='flex gap-2'>
                <input
                  type='text'
                  value={previewQuery}
                  onChange={(event) => setPreviewQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void runPreview();
                  }}
                  className='flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm'
                />
                <button
                  type='button'
                  disabled={previewLoading}
                  onClick={() => void runPreview()}
                  className='rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50'
                >
                  {previewLoading
                    ? t('client.running')
                    : t('client.previewButton')}
                </button>
              </div>
              {previewHint ? (
                <p className='text-xs text-amber-700 dark:text-amber-400'>
                  {previewHint}
                </p>
              ) : null}
              {previewResult ? (
                <div className='space-y-2'>
                  <div className='text-xs text-muted-foreground'>
                    {t('client.resultSummary', {
                      provider: previewResult.provider,
                      total: previewResult.totalMatched,
                      shown: previewResult.items.length,
                    })}
                  </div>
                  <div className='divide-y divide-border rounded-lg border border-border'>
                    {previewResult.items.map((item) => (
                      <div key={item.id} className='p-2.5'>
                        <div className='text-sm font-medium'>
                          {clientExample.formatTitle(item)}
                        </div>
                        <div className='text-xs text-muted-foreground'>
                          {item.summary}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      ) : (
        <section className='flex flex-col gap-4 rounded-xl border border-border bg-card p-5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className='text-base font-semibold'>{t('providers.title')}</h2>
            <Badge>
              {t('providers.activeCount', {
                count: settings.runtime.activeProviders.length,
              })}
            </Badge>
          </div>

          {settings.providers.length === 0 ? (
            <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
              {t('providers.empty')}
            </div>
          ) : (
            <div className='divide-y divide-border rounded-lg border border-border'>
              {settings.providers.map((provider) => (
                <div
                  key={provider.name}
                  className='flex flex-wrap items-center justify-between gap-3 p-3'
                >
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='font-mono text-sm font-medium'>
                      {provider.name}
                    </span>
                    <Badge tone='primary'>
                      {provider.variant ?? 'unknown'}
                    </Badge>
                    {provider.hasSecret ? (
                      <Badge>{t('providers.secretBadge')}</Badge>
                    ) : null}
                  </div>
                  <button
                    type='button'
                    disabled={readOnly || providerBusy || !provider.deletable}
                    onClick={() => void handleDeleteProvider(provider.name)}
                    className='inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50'
                  >
                    <Trash2 className='size-3.5' />
                    {t('providers.delete')}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className='grid gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-4'>
            <input
              type='text'
              value={providerName}
              disabled={readOnly || providerBusy}
              onChange={(event) => setProviderName(event.target.value)}
              placeholder={t('providers.nameLabel')}
              className='rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm'
            />
            <select
              value={providerType}
              disabled={readOnly || providerBusy}
              onChange={(event) =>
                setProviderType(
                  event.target.value === 'http' ? 'http' : 'local',
                )
              }
              className='rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm'
            >
              <option value='local'>local</option>
              <option value='http'>http</option>
            </select>
            {providerType === 'local' ? (
              <input
                type='text'
                value={providerPrefix}
                disabled={readOnly || providerBusy}
                onChange={(event) => setProviderPrefix(event.target.value)}
                placeholder={t('providers.prefixLabel')}
                className='rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm'
              />
            ) : (
              <>
                <input
                  type='url'
                  value={providerEndpoint}
                  disabled={readOnly || providerBusy}
                  onChange={(event) => setProviderEndpoint(event.target.value)}
                  placeholder={t('providers.endpointLabel')}
                  className='rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm'
                />
                <input
                  type='password'
                  value={providerApiKey}
                  disabled={readOnly || providerBusy}
                  onChange={(event) => setProviderApiKey(event.target.value)}
                  placeholder={t('providers.apiKeyLabel')}
                  className='rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm'
                />
              </>
            )}
            <div className='flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-4'>
              <label className='flex items-center gap-2 text-xs font-medium'>
                <input
                  type='checkbox'
                  checked={providerEnabled}
                  disabled={readOnly || providerBusy}
                  onChange={(event) => setProviderEnabled(event.target.checked)}
                  className='size-4 rounded border-border'
                />
                {t('providers.enabledLabel')}
              </label>
              <button
                type='button'
                disabled={readOnly || providerBusy}
                onClick={() => void handleUpsertProvider()}
                className='inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50'
              >
                <Plus className='size-3.5' />
                {t('providers.saveProvider')}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
