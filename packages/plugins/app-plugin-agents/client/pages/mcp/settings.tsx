/**
 * System settings › AI › MCP (MCP access): whether `/api/mcp` answers, whether it only reads, and which modules it exposes.
 * Every module, business or system, is open unless unchecked (`excludedModules`); a change is a draft until saved,
 * which applies it at once through the configuration store.
 */
import {
  ApiClientError,
  ListEmpty,
  ListNoResults,
  useUnsavedChanges,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  BookOpenIcon,
  InfoIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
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
  McpActionSummary,
  McpModuleView,
  McpSettingsChange,
  McpSettingsView,
} from '../../../shared/mcp.js';
import { AgListError, AgListSkeleton } from '../../components/ag-states.js';
import { useFirstLoadFailure } from '../../hooks/use-first-load-failure.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Card } from '../../components/ui/card.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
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
}

const draftOf = (settings: McpSettingsView): Draft => ({
  enabled: settings.enabled,
  readOnly: settings.readOnly,
  excludedModules: [...settings.excludedModules].sort(),
});

const sameDraft = (a: Draft, b: Draft): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const isChecked = (draft: Draft, module: McpModuleView): boolean =>
  !draft.excludedModules.includes(module.module);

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
  // Kept here: the form is rebuilt when a save changes the revision, and the guide's "Enable MCP access now" saves.
  const [guideOpen, setGuideOpen] = useState(false);
  const failure = useFirstLoadFailure(settings);
  if (!data)
    return (
      <Layout>
        {failure ? (
          <AgListError title={t('mcp.loadFailed')} failure={failure} />
        ) : (
          <AgListSkeleton rows={6} />
        )}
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

type GroupId = McpModuleView['category'];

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
  const open = modules.filter((module) => isChecked(draft, module)).length;
  const matcher = (text: string) => {
    const needle = text.trim().toLowerCase();
    return (module: McpModuleView) =>
      !needle ||
      [module.module, module.name, module.description].some((value) =>
        value.toLowerCase().includes(needle),
      );
  };
  const searching = query.trim() !== '';
  const groups = (
    [
      ['business', t('mcp.modules.business')],
      ['system', t('mcp.modules.system')],
    ] as const
  ).map(([id, title]) => {
    const all = modules.filter((module) => module.category === id);
    return { id, title, all, shown: all.filter(matcher(query)) };
  });
  // Business starts open; a switched-off system module opens its group when the form loads with one.
  const [expanded, setExpanded] = useState<GroupId[]>(() => [
    'business',
    ...(modules.some(
      (module) => module.category === 'system' && !isChecked(draft, module),
    )
      ? (['system'] as const)
      : []),
  ]);

  const search = (text: string) => {
    setQuery(text);
    // Typing opens every group with a match; the person may still fold one while the search stays.
    if (text.trim())
      setExpanded(
        groups
          .filter((group) => group.all.some(matcher(text)))
          .map((group) => group.id),
      );
  };
  const toggle = (module: McpModuleView, on: boolean) =>
    onChange({
      ...draft,
      excludedModules: toggled(draft.excludedModules, module.module, !on),
    });
  const toggleGroup = (group: readonly McpModuleView[], on: boolean) => {
    const ids = new Set(group.map((module) => module.module));
    onChange({
      ...draft,
      excludedModules: on
        ? draft.excludedModules.filter((id) => !ids.has(id))
        : [...new Set([...draft.excludedModules, ...ids])].sort(),
    });
  };

  const visible = groups.filter(
    (group) => group.all.length > 0 && (!searching || group.shown.length > 0),
  );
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
        {modules.length === 0 ? null : (
          <InputGroup className='max-w-xs'>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              data-testid='agents-mcp-module-search'
              value={query}
              placeholder={t('mcp.modules.search')}
              aria-label={t('mcp.modules.search')}
              onChange={(event) => search(event.target.value)}
            />
            {query ? (
              <InputGroupAddon align='inline-end'>
                {/* Clearing only empties the search: which modules are checked stays as it was. */}
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-xs'
                  aria-label={t('mcp.modules.clearSearch')}
                  onClick={() => search('')}
                >
                  <XIcon aria-hidden />
                </Button>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        )}
        {modules.length === 0 ? (
          <ListEmpty
            density='inline'
            title={t('mcp.modules.empty')}
            description={t('mcp.modules.emptyHint')}
          />
        ) : visible.length === 0 ? (
          <ListNoResults
            density='inline'
            description={t('mcp.modules.noMatch')}
            onClear={() => search('')}
          />
        ) : (
          <Accordion
            multiple
            value={expanded}
            onValueChange={(value) => setExpanded(value as GroupId[])}
            className='gap-3'
          >
            {visible.map((group) => {
              const checked = group.all.filter((module) =>
                isChecked(draft, module),
              ).length;
              return (
                <AccordionItem
                  key={group.id}
                  value={group.id}
                  data-testid={`agents-mcp-group-${group.id}`}
                  className='overflow-hidden rounded-lg border not-last:border-b'
                >
                  {/* The group's checkbox sits beside the trigger, never inside it, so checking never folds. */}
                  <AccordionHeader className='items-center gap-3 bg-muted/60 px-3'>
                    <Checkbox
                      data-testid={`agents-mcp-group-${group.id}-checkbox`}
                      aria-label={group.title}
                      checked={checked === group.all.length}
                      indeterminate={checked > 0 && checked < group.all.length}
                      // While searching some modules are hidden; switching the whole group would change them unseen.
                      disabled={!editable || searching}
                      onCheckedChange={(on) => toggleGroup(group.all, on)}
                    />
                    <AccordionTrigger className='gap-3 rounded-none py-2.5'>
                      <span className='flex-1 text-sm font-semibold'>
                        {group.title}
                      </span>
                      <span className='shrink-0 text-xs font-normal text-muted-foreground'>
                        {t('mcp.modules.groupOpen', {
                          open: checked,
                          total: group.all.length,
                        })}
                      </span>
                    </AccordionTrigger>
                  </AccordionHeader>
                  <AccordionContent className='divide-y border-t'>
                    {group.shown.map((module) => (
                      <ModuleRow
                        key={module.module}
                        module={module}
                        checked={isChecked(draft, module)}
                        readOnly={draft.readOnly}
                        editable={editable}
                        onToggle={(on) => toggle(module, on)}
                      />
                    ))}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
        <p className='text-xs text-muted-foreground'>{t('mcp.securityHint')}</p>
      </div>
    </Card>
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
        </label>
        {checked ? null : <AgTag tone='grey'>{t('mcp.modules.blocked')}</AgTag>}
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
        <div className='bg-muted/30 px-10 pb-3'>
          <TooltipProvider>
            <div className='flex flex-wrap gap-1.5'>
              {module.actions.map((action) => (
                <ActionChip
                  key={action.actionId}
                  action={action}
                  blocked={readOnly && !action.readOnly}
                />
              ))}
            </div>
          </TooltipProvider>
        </div>
      ) : null}
    </div>
  );
}

/** An action of an expanded module; hovering or focusing it shows what the action does. */
function ActionChip({
  action,
  blocked,
}: {
  readonly action: McpActionSummary;
  readonly blocked: boolean;
}): ReactElement {
  const { t } = useTranslation(NS);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type='button'
            data-testid={`agents-mcp-action-${action.actionId}`}
            data-blocked={blocked || undefined}
            className={cn(
              'inline-flex cursor-default items-center gap-1.5 rounded-md border bg-card px-1.5 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring',
              blocked && 'opacity-60',
            )}
          />
        }
      >
        <AgTag
          tone={action.readOnly ? 'green' : 'amber'}
          className='px-1 text-[10px]'
        >
          {action.readOnly ? t('mcp.modules.read') : t('mcp.modules.write')}
        </AgTag>
        <code className={cn('font-mono text-xs', blocked && 'line-through')}>
          {action.actionId}
        </code>
      </TooltipTrigger>
      <TooltipContent
        data-testid='agents-mcp-action-tooltip'
        className='flex-col items-start'
      >
        <span>{action.summary}</span>
        {action.description && action.description !== action.summary ? (
          <span className='opacity-80'>{action.description}</span>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}
