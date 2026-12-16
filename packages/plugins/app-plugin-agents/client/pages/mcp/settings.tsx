/**
 * System settings › AI › MCP Server: whether `/api/mcp` answers, whether it only reads, and which modules it exposes.
 * Business modules are open unless unchecked (`excludedModules`), system modules closed unless checked
 * (`includedSystemModules`); a change is a draft until saved, which applies it at once through the configuration store.
 */
import { ApiClientError, useUnsavedChanges } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  BookOpenIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  InfoIcon,
  SearchIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import {
  useMemo,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from 'cn';
import type {
  McpModuleView,
  McpSettingsChange,
  McpSettingsView,
} from '../../../shared/mcp.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Card } from '../../components/ui/card.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Input } from '../../components/ui/input.js';
import { Switch } from '../../components/ui/switch.js';
import { useNotify } from '../../hooks/use-notify.js';
import {
  CopyButton,
  McpConnectDialog,
  MetaTools,
} from '../../launchers/mcp-connect-dialog.js';
import {
  mcpEndpointUrl,
  useMcpInfo,
  useMcpSettings,
  useSaveMcpSettings,
} from '../../shell/mcp-entry-store.js';

const NS = '@nocobase/app-plugin-agents';

/** The frame an ejected page puts around the content: the title's status badges beside the heading. */
export interface McpPageLayoutProps {
  readonly status?: ReactNode;
  readonly children: ReactNode;
}

interface Draft {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly excludedModules: readonly string[];
  readonly includedSystemModules: readonly string[];
}

const draftOf = (settings: McpSettingsView): Draft => ({
  enabled: settings.enabled,
  readOnly: settings.readOnly,
  excludedModules: [...settings.excludedModules].sort(),
  includedSystemModules: [...settings.includedSystemModules].sort(),
});

const sameDraft = (a: Draft, b: Draft): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const isChecked = (draft: Draft, module: McpModuleView): boolean =>
  module.category === 'business'
    ? !draft.excludedModules.includes(module.module)
    : draft.includedSystemModules.includes(module.module);

const toggled = (list: readonly string[], id: string, on: boolean) =>
  (on
    ? [...new Set([...list, id])]
    : list.filter((item) => item !== id)
  ).sort();

/** The MCP Server settings, framed by `layout`. */
export function McpSettingsContent({
  layout: Layout,
}: {
  readonly layout: ComponentType<McpPageLayoutProps>;
}): ReactElement {
  const { t } = useTranslation(NS);
  const settings = useMcpSettings();
  const data = settings.data;
  // Kept here: the form is rebuilt when a save changes the revision, and the guide's "Enable MCP Server now" saves.
  const [guideOpen, setGuideOpen] = useState(false);
  if (settings.isPending)
    return (
      <Layout>
        <AgListSkeleton rows={6} />
      </Layout>
    );
  if (!data)
    return (
      <Layout>
        <AgLoadError
          title={t('mcp.loadFailed')}
          error={settings.error}
          onRetry={() => void settings.refetch()}
        />
      </Layout>
    );
  return (
    <McpSettingsForm
      key={data.revision}
      settings={data}
      layout={Layout}
      guideOpen={guideOpen}
      onGuideOpenChange={setGuideOpen}
    />
  );
}

function McpSettingsForm({
  settings,
  layout: Layout,
  guideOpen,
  onGuideOpenChange: setGuideOpen,
}: {
  readonly settings: McpSettingsView;
  readonly layout: ComponentType<McpPageLayoutProps>;
  readonly guideOpen: boolean;
  readonly onGuideOpenChange: (open: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const notify = useNotify();
  const save = useSaveMcpSettings();
  const { refetch } = useMcpSettings();
  const { info } = useMcpInfo();
  const saved = useMemo(() => draftOf(settings), [settings]);
  const [draft, setDraft] = useState<Draft>(saved);
  const editable = settings.canManage;
  const dirty = editable && !sameDraft(draft, saved);
  const markSaved = useUnsavedChanges(dirty);
  const url = mcpEndpointUrl(settings.endpoint);

  const submit = () => {
    const change: McpSettingsChange = { revision: settings.revision, ...draft };
    save.mutate(change, {
      onSuccess: () => {
        markSaved();
        notify.success(t('mcp.unsaved.saved'));
      },
      onError: (error) => {
        if (
          error instanceof ApiClientError &&
          error.reason === 'CONFIG_REVISION_CONFLICT'
        ) {
          notify.error(error, t('mcp.unsaved.conflict'));
          // The newer settings replace the form (it is keyed by revision).
          void refetch();
        } else notify.error(error);
      },
    });
  };

  const status = (
    <>
      <AgTag
        tone={draft.enabled ? 'green' : 'grey'}
        dot
        data-testid='agents-mcp-status'
      >
        {draft.enabled ? t('mcp.status.enabled') : t('mcp.status.disabled')}
      </AgTag>
      {draft.readOnly ? (
        <AgTag tone='amber'>{t('mcp.status.readOnly')}</AgTag>
      ) : null}
    </>
  );

  return (
    <Layout status={status}>
      <div className='max-w-4xl space-y-4'>
        {!settings.storeEnabled ? (
          <Alert>
            <InfoIcon />
            <AlertDescription>{t('mcp.storeDisabled')}</AlertDescription>
          </Alert>
        ) : !editable ? (
          <Alert data-testid='agents-mcp-read-only-access'>
            <InfoIcon />
            <AlertDescription>{t('mcp.readOnlyAccess')}</AlertDescription>
          </Alert>
        ) : null}

        <Card className='gap-0 px-5 py-0'>
          <SettingRow
            title={t('mcp.enable.title')}
            description={t('mcp.enable.description', {
              path: settings.endpoint,
            })}
          >
            <Switch
              data-testid='agents-mcp-enabled'
              aria-label={t('mcp.enable.title')}
              checked={draft.enabled}
              disabled={!editable}
              onCheckedChange={(enabled) => setDraft({ ...draft, enabled })}
            />
          </SettingRow>
          <SettingRow
            title={t('mcp.readOnly.title')}
            description={t('mcp.readOnly.description')}
          >
            <Switch
              data-testid='agents-mcp-read-only'
              aria-label={t('mcp.readOnly.title')}
              checked={draft.readOnly}
              disabled={!editable}
              onCheckedChange={(readOnly) => setDraft({ ...draft, readOnly })}
            />
          </SettingRow>
          <div className='space-y-3 py-4'>
            <div>
              <div className='text-sm font-medium'>
                {t('mcp.endpoint.title')}
              </div>
              <p className='mt-1 text-xs text-muted-foreground'>
                {t('mcp.endpoint.description')}
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-muted py-1 pr-1 pl-3'>
                <code
                  data-testid='agents-mcp-endpoint'
                  className='min-w-0 flex-1 truncate font-mono text-sm'
                >
                  {url}
                </code>
                <CopyButton
                  testId='agents-mcp-copy-endpoint'
                  value={url}
                  label={t('mcp.endpoint.copy')}
                  copiedLabel={t('mcp.endpoint.copied')}
                />
              </div>
              <Button
                variant='outline'
                data-testid='agents-mcp-guide'
                onClick={() => setGuideOpen(true)}
              >
                <BookOpenIcon />
                {t('mcp.endpoint.guide')}
              </Button>
            </div>
            <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
              <MetaTools label={t('mcp.metaTools')} />
              <span className='text-xs text-muted-foreground'>
                · {t('mcp.excludedNote')}
              </span>
            </div>
          </div>
        </Card>

        <ModulesCard
          modules={settings.modules}
          draft={draft}
          editable={editable}
          onChange={setDraft}
        />

        {dirty ? (
          <div
            data-testid='agents-mcp-save-bar'
            className='sticky bottom-3 z-10 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-card-foreground shadow-sm'
          >
            <AgTag tone='amber'>{t('mcp.unsaved.badge')}</AgTag>
            <span
              role='status'
              className='mr-auto text-sm text-muted-foreground'
            >
              {t('mcp.unsaved.message')}
            </span>
            <Button
              variant='outline'
              disabled={save.isPending}
              onClick={() => setDraft(saved)}
              data-testid='agents-mcp-reset'
            >
              {t('mcp.unsaved.reset')}
            </Button>
            <Button
              disabled={save.isPending}
              onClick={submit}
              data-testid='agents-mcp-save'
            >
              {t('mcp.unsaved.save')}
            </Button>
          </div>
        ) : null}
      </div>
      {guideOpen ? (
        <McpConnectDialog
          info={{
            appName: info?.appName ?? '',
            enabled: settings.enabled,
            readOnly: settings.readOnly,
            endpoint: settings.endpoint,
            canUse: info?.canUse ?? false,
            canManage: settings.canManage,
          }}
          open={guideOpen}
          onOpenChange={setGuideOpen}
        />
      ) : null}
    </Layout>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='flex items-center justify-between gap-6 border-b py-4'>
      <div className='min-w-0'>
        <div className='text-sm font-medium'>{title}</div>
        <p className='mt-1 text-xs text-muted-foreground'>{description}</p>
      </div>
      {children}
    </div>
  );
}

function ModulesCard({
  modules,
  draft,
  editable,
  onChange,
}: {
  readonly modules: readonly McpModuleView[];
  readonly draft: Draft;
  readonly editable: boolean;
  readonly onChange: (draft: Draft) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const [query, setQuery] = useState('');
  const business = modules.filter((module) => module.category === 'business');
  const system = modules.filter((module) => module.category === 'system');
  const open = modules.filter((module) => isChecked(draft, module)).length;
  const needle = query.trim().toLowerCase();
  const matches = (module: McpModuleView) =>
    !needle ||
    [module.module, module.name, module.description].some((value) =>
      value.toLowerCase().includes(needle),
    );
  const systemChecked = system.some((module) => isChecked(draft, module));
  // A checked system module starts visible: its group opens when the form loads with one.
  const [systemOpen, setSystemOpen] = useState(systemChecked);
  const [businessOpen, setBusinessOpen] = useState(true);

  const toggle = (module: McpModuleView, on: boolean) =>
    onChange(
      module.category === 'business'
        ? {
            ...draft,
            excludedModules: toggled(draft.excludedModules, module.module, !on),
          }
        : {
            ...draft,
            includedSystemModules: toggled(
              draft.includedSystemModules,
              module.module,
              on,
            ),
          },
    );

  const shownBusiness = business.filter(matches);
  const shownSystem = system.filter(matches);
  return (
    <Card className='gap-0 py-0' data-testid='agents-mcp-modules'>
      <div className='flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4'>
        <div className='min-w-0 flex-1'>
          <div className='text-sm font-semibold'>{t('mcp.modules.title')}</div>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('mcp.modules.description')}
          </p>
        </div>
        <AgTag tone='blue' data-testid='agents-mcp-open-count'>
          {t('mcp.modules.open', { open, total: modules.length })}
        </AgTag>
      </div>
      <div className='space-y-3 px-5 py-4'>
        {draft.readOnly ? (
          <Alert data-testid='agents-mcp-read-only-banner'>
            <TriangleAlertIcon />
            <AlertDescription>
              {t('mcp.modules.readOnlyBanner')}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='relative w-full max-w-xs'>
            <SearchIcon className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              data-testid='agents-mcp-module-search'
              className='pl-8'
              value={query}
              placeholder={t('mcp.modules.search')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {editable ? (
            <div className='flex items-center gap-1'>
              <Button
                variant='ghost'
                size='sm'
                className='text-muted-foreground'
                data-testid='agents-mcp-select-business'
                onClick={() => onChange({ ...draft, excludedModules: [] })}
              >
                {t('mcp.modules.selectBusiness')}
              </Button>
              <Button
                variant='ghost'
                size='sm'
                className='text-muted-foreground'
                data-testid='agents-mcp-clear-system'
                onClick={() =>
                  onChange({ ...draft, includedSystemModules: [] })
                }
              >
                {t('mcp.modules.clearSystem')}
              </Button>
            </div>
          ) : null}
        </div>
        {modules.length === 0 ? (
          <p className='py-6 text-center text-sm text-muted-foreground'>
            {t('mcp.modules.empty')}
          </p>
        ) : (
          <>
            <ModuleGroup
              testId='agents-mcp-group-business'
              title={t('mcp.modules.business')}
              hint={t('mcp.modules.businessHint')}
              count={t('mcp.modules.groupOpen', {
                open: business.filter((module) => isChecked(draft, module))
                  .length,
                total: business.length,
              })}
              open={businessOpen || Boolean(needle)}
              onOpenChange={setBusinessOpen}
              modules={shownBusiness}
              draft={draft}
              editable={editable}
              onToggle={toggle}
            />
            <ModuleGroup
              testId='agents-mcp-group-system'
              title={t('mcp.modules.system')}
              hint={t('mcp.modules.systemHint')}
              count={t('mcp.modules.groupOpen', {
                open: system.filter((module) => isChecked(draft, module))
                  .length,
                total: system.length,
              })}
              open={systemOpen || Boolean(needle)}
              onOpenChange={setSystemOpen}
              modules={shownSystem}
              draft={draft}
              editable={editable}
              onToggle={toggle}
            />
            {needle && shownBusiness.length + shownSystem.length === 0 ? (
              <p className='py-4 text-center text-sm text-muted-foreground'>
                {t('mcp.modules.noMatch')}
              </p>
            ) : null}
          </>
        )}
        <p className='text-xs text-muted-foreground'>{t('mcp.securityHint')}</p>
      </div>
    </Card>
  );
}

function ModuleGroup({
  testId,
  title,
  hint,
  count,
  open,
  onOpenChange,
  modules,
  draft,
  editable,
  onToggle,
}: {
  readonly testId: string;
  readonly title: string;
  readonly hint: string;
  readonly count: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly modules: readonly McpModuleView[];
  readonly draft: Draft;
  readonly editable: boolean;
  readonly onToggle: (module: McpModuleView, on: boolean) => void;
}): ReactElement {
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;
  return (
    <div className='overflow-hidden rounded-lg border' data-testid={testId}>
      <button
        type='button'
        aria-expanded={open}
        className='flex w-full items-center gap-2 bg-muted/60 px-3 py-2.5 text-left'
        onClick={() => onOpenChange(!open)}
      >
        <Chevron className='size-4 shrink-0 text-muted-foreground' />
        <span className='text-sm font-semibold'>{title}</span>
        <span className='min-w-0 flex-1 truncate text-xs text-muted-foreground'>
          {hint}
        </span>
        <span className='shrink-0 text-xs text-muted-foreground'>{count}</span>
      </button>
      {open && modules.length > 0 ? (
        <div className='divide-y border-t'>
          {modules.map((module) => (
            <ModuleRow
              key={module.module}
              module={module}
              checked={isChecked(draft, module)}
              readOnly={draft.readOnly}
              editable={editable}
              onToggle={(on) => onToggle(module, on)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ModuleRow({
  module,
  checked,
  readOnly,
  editable,
  onToggle,
}: {
  readonly module: McpModuleView;
  readonly checked: boolean;
  readonly readOnly: boolean;
  readonly editable: boolean;
  readonly onToggle: (on: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const [expanded, setExpanded] = useState(false);
  const available = module.actions.filter(
    (action) => !readOnly || action.readOnly,
  ).length;
  const id = `agents-mcp-module-${module.module}`;
  return (
    <div data-testid={id}>
      <div className='flex items-center gap-3 px-3 py-3'>
        <Checkbox
          id={`${id}-checkbox`}
          aria-label={module.name}
          checked={checked}
          disabled={!editable}
          onCheckedChange={(on) => onToggle(on)}
        />
        <label htmlFor={`${id}-checkbox`} className='min-w-0 flex-1'>
          <span className='flex flex-wrap items-baseline gap-x-2'>
            <span className='text-sm font-medium'>{module.name}</span>
            <code className='font-mono text-xs text-muted-foreground'>
              {module.module}
            </code>
          </span>
          <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
            {module.description}
          </span>
        </label>
        {module.category === 'business' && !checked ? (
          <AgTag tone='grey'>{t('mcp.modules.blocked')}</AgTag>
        ) : null}
        {module.category === 'system' && checked ? (
          <AgTag tone='amber'>{t('mcp.modules.explicitlyEnabled')}</AgTag>
        ) : null}
        <span className='shrink-0 text-xs text-muted-foreground'>
          {t('mcp.modules.actionCount', { count: available })}
        </span>
        <Button
          variant='ghost'
          size='sm'
          className='text-muted-foreground'
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? t('mcp.modules.hideActions')
            : t('mcp.modules.viewActions')}
        </Button>
      </div>
      {expanded ? (
        <div className='space-y-2 bg-muted/30 px-10 pb-3'>
          <p className='text-xs text-muted-foreground'>
            {t('mcp.modules.actionsPreview')}
          </p>
          <div className='flex flex-wrap gap-1.5'>
            {module.actions.map((action) => {
              const blocked = readOnly && !action.readOnly;
              return (
                <span
                  key={action.actionId}
                  title={action.summary}
                  data-blocked={blocked || undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md border bg-card px-1.5 py-0.5',
                    blocked && 'opacity-60',
                  )}
                >
                  <AgTag
                    tone={action.readOnly ? 'green' : 'amber'}
                    className='px-1 text-[10px]'
                  >
                    {action.readOnly
                      ? t('mcp.modules.read')
                      : t('mcp.modules.write')}
                  </AgTag>
                  <code
                    className={cn(
                      'font-mono text-xs',
                      blocked && 'line-through',
                    )}
                  >
                    {action.actionId}
                  </code>
                </span>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
