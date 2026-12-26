/**
 * System settings › AI › CLI (CLI access): whether external CLI clients may connect, whether they are read-only,
 * the active command name (`bin`) and display name (`displayName`), and which modules are open (`excludedModules`).
 * Mirrors System settings › AI › MCP while showing live per-command rows on module expansion.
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
import {
  CLI_BUILT_IN_COMMANDS,
  CLI_DISPLAY_NAME_MAX_LENGTH,
  cliBinIssue,
  cliEnvPrefixOf,
  type CliCommandSummary,
  type CliModuleView,
  type CliSettingsChange,
  type CliSettingsView,
} from '../../../shared/cli-access.js';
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
import { Input } from '../../components/ui/input.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Label } from '../../components/ui/label.js';
import { Switch } from '../../components/ui/switch.js';
import { useNotify } from '../../hooks/use-notify.js';
import { CliInstallDialog } from '../../launchers/cli-install-dialog.js';
import { CopyButton } from '../../launchers/mcp-connect-dialog.js';
import {
  cliInstallScriptUrl,
  useCliInfo,
  useCliSettings,
  useSaveCliSettings,
} from '../../shell/cli-entry-store.js';

const NS = '@nocobase/app-plugin-agents';

/** The frame an ejected page puts around the content: the title's status badges beside the heading. */
export interface CliPageLayoutProps {
  readonly status?: ReactNode;
  readonly children: ReactNode;
}

interface Draft {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly bin: string;
  readonly displayName: string;
  readonly excludedModules: readonly string[];
}

const draftOf = (settings: CliSettingsView): Draft => ({
  enabled: settings.enabled,
  readOnly: settings.readOnly,
  bin: settings.configuredBin || settings.bin,
  displayName: settings.configuredDisplayName,
  excludedModules: [...settings.excludedModules].sort(),
});

const sameDraft = (a: Draft, b: Draft): boolean =>
  a.enabled === b.enabled &&
  a.readOnly === b.readOnly &&
  a.bin.trim() === b.bin.trim() &&
  a.displayName.trim() === b.displayName.trim() &&
  JSON.stringify(a.excludedModules) === JSON.stringify(b.excludedModules);

const isChecked = (draft: Draft, module: CliModuleView): boolean =>
  !draft.excludedModules.includes(module.module);

const toggled = (list: readonly string[], id: string, on: boolean) =>
  (on
    ? [...new Set([...list, id])]
    : list.filter((item) => item !== id)
  ).sort();

/** The CLI access settings, framed by `layout`. */
export function CliSettingsContent({
  layout: Layout,
}: {
  readonly layout: ComponentType<CliPageLayoutProps>;
}): ReactElement {
  const { t } = useTranslation(NS);
  const settings = useCliSettings();
  const data = settings.data;
  const [guideOpen, setGuideOpen] = useState(false);

  const failure = useFirstLoadFailure(settings);
  if (!data)
    return (
      <Layout>
        {failure ? (
          <AgListError title={t('cliSettings.loadFailed')} failure={failure} />
        ) : (
          <AgListSkeleton rows={6} />
        )}
      </Layout>
    );
  return (
    <CliSettingsForm
      key={data.revision}
      settings={data}
      layout={Layout}
      guideOpen={guideOpen}
      onGuideOpenChange={setGuideOpen}
    />
  );
}

function CliSettingsForm({
  settings,
  layout: Layout,
  guideOpen,
  onGuideOpenChange: setGuideOpen,
}: {
  readonly settings: CliSettingsView;
  readonly layout: ComponentType<CliPageLayoutProps>;
  readonly guideOpen: boolean;
  readonly onGuideOpenChange: (open: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const notify = useNotify();
  const save = useSaveCliSettings();
  const { refetch } = useCliSettings();
  const { info } = useCliInfo();
  const saved = useMemo(() => draftOf(settings), [settings]);
  const [draft, setDraft] = useState<Draft>(saved);
  const editable = settings.canManage;

  const trimmedBin = draft.bin.trim();
  const binChanged = trimmedBin !== saved.bin.trim();
  const binIssue =
    settings.binEditable &&
    trimmedBin !== '' &&
    (binChanged || trimmedBin !== settings.defaultBin)
      ? cliBinIssue(trimmedBin)
      : null;
  const activeBin =
    settings.binEditable && trimmedBin && !binIssue ? trimmedBin : settings.bin;
  const activeEnvPrefix =
    trimmedBin && trimmedBin !== settings.bin && !binIssue
      ? cliEnvPrefixOf(trimmedBin)
      : settings.envPrefix;
  const renamedBin =
    settings.binEditable &&
    binChanged &&
    !binIssue &&
    activeBin !== settings.bin;

  const dirty = editable && !sameDraft(draft, saved);
  const markSaved = useUnsavedChanges(dirty);
  const installScriptUrl = cliInstallScriptUrl(settings.installScriptPath);
  const installPreview = `curl -fsSL ${installScriptUrl} | sh -s -- --token <token>`;

  const submit = () => {
    if (binIssue) return;
    const change: CliSettingsChange = {
      revision: settings.revision,
      enabled: draft.enabled,
      readOnly: draft.readOnly,
      ...(settings.binEditable
        ? {
            bin:
              trimmedBin === '' || trimmedBin === settings.defaultBin
                ? ''
                : trimmedBin,
          }
        : {}),
      displayName: draft.displayName.trim(),
      excludedModules: draft.excludedModules,
    };
    save.mutate(change, {
      onSuccess: () => {
        markSaved();
        notify.success(t('cliSettings.unsaved.saved'));
      },
      onError: (error) => {
        if (
          error instanceof ApiClientError &&
          error.reason === 'CONFIG_REVISION_CONFLICT'
        ) {
          notify.error(error, t('cliSettings.unsaved.conflict'));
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
        data-testid='agents-cli-status'
      >
        {draft.enabled
          ? t('cliSettings.status.enabled')
          : t('cliSettings.status.disabled')}
      </AgTag>
      {draft.readOnly ? (
        <AgTag tone='amber'>{t('cliSettings.status.readOnly')}</AgTag>
      ) : null}
    </>
  );

  return (
    <Layout status={status}>
      <div className='max-w-4xl space-y-4'>
        {!settings.storeEnabled ? (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              {t('cliSettings.storeDisabled')}
            </AlertDescription>
          </Alert>
        ) : !editable ? (
          <Alert data-testid='agents-cli-read-only-access'>
            <InfoIcon />
            <AlertDescription>
              {t('cliSettings.readOnlyAccess')}
            </AlertDescription>
          </Alert>
        ) : null}

        <Card className='gap-0 px-5 py-0'>
          <SettingRow
            title={t('cliSettings.enable.title')}
            description={t('cliSettings.enable.description')}
          >
            <Switch
              data-testid='agents-cli-enabled'
              aria-label={t('cliSettings.enable.title')}
              checked={draft.enabled}
              disabled={!editable}
              onCheckedChange={(enabled) => setDraft({ ...draft, enabled })}
            />
          </SettingRow>

          <SettingRow
            title={t('cliSettings.readOnly.title')}
            description={t('cliSettings.readOnly.description')}
          >
            <Switch
              data-testid='agents-cli-read-only'
              aria-label={t('cliSettings.readOnly.title')}
              checked={draft.readOnly}
              disabled={!editable}
              onCheckedChange={(readOnly) => setDraft({ ...draft, readOnly })}
            />
          </SettingRow>

          <div className='space-y-3 border-b py-4'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label htmlFor='agents-cli-bin-input'>
                  {t('cliSettings.brand.binLabel')}
                </Label>
                <Input
                  id='agents-cli-bin-input'
                  data-testid='agents-cli-bin'
                  className='font-mono'
                  value={draft.bin}
                  placeholder={settings.defaultBin}
                  disabled={!editable || !settings.binEditable}
                  aria-invalid={binIssue !== null}
                  onChange={(event) =>
                    setDraft({ ...draft, bin: event.target.value })
                  }
                />
                {binIssue === 'format' ? (
                  <p
                    data-testid='agents-cli-bin-error'
                    className='text-xs text-destructive'
                  >
                    {t('cliSettings.brand.binFormatError')}
                  </p>
                ) : binIssue === 'reserved' ? (
                  <p
                    data-testid='agents-cli-bin-error'
                    className='text-xs text-destructive'
                  >
                    {t('cliSettings.brand.binReservedError', {
                      bin: trimmedBin,
                    })}
                  </p>
                ) : !settings.binEditable ? (
                  <p className='text-xs text-muted-foreground'>
                    {t('cliSettings.brand.binNotEditable')}
                  </p>
                ) : (
                  <p
                    data-testid='agents-cli-env-preview'
                    className='text-xs text-muted-foreground'
                  >
                    {t('cliSettings.brand.envPrefixHint', {
                      prefix: activeEnvPrefix,
                    })}
                  </p>
                )}
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='agents-cli-display-name-input'>
                  {t('cliSettings.brand.displayNameLabel')}
                </Label>
                <Input
                  id='agents-cli-display-name-input'
                  data-testid='agents-cli-display-name'
                  value={draft.displayName}
                  maxLength={CLI_DISPLAY_NAME_MAX_LENGTH}
                  placeholder={settings.defaultDisplayName}
                  disabled={!editable}
                  onChange={(event) =>
                    setDraft({ ...draft, displayName: event.target.value })
                  }
                />
                <p className='text-xs text-muted-foreground'>
                  {t('cliSettings.brand.displayNameHint', {
                    fallback: settings.defaultDisplayName,
                  })}
                </p>
              </div>
            </div>

            {renamedBin ? (
              <Alert data-testid='agents-cli-rename-warning'>
                <TriangleAlertIcon />
                <AlertDescription>
                  {t('cliSettings.brand.renameWarning', {
                    from: settings.bin,
                    to: activeBin,
                  })}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          <div className='space-y-3 py-4'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <div className='text-sm font-medium'>
                  {t('cliSettings.install.title')}
                </div>
                <p className='mt-1 text-xs text-muted-foreground'>
                  {t('cliSettings.install.description')}
                </p>
              </div>
              {settings.available && settings.version ? (
                <AgTag tone='blue' data-testid='agents-cli-version'>
                  {`v${settings.version}`}
                </AgTag>
              ) : (
                <AgTag tone='amber' data-testid='agents-cli-unbuilt'>
                  {t('cliSettings.install.notBuilt')}
                </AgTag>
              )}
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <div className='flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-muted py-1 pr-1 pl-3'>
                <code
                  data-testid='agents-cli-install-script'
                  className='min-w-0 flex-1 truncate font-mono text-sm'
                >
                  {installPreview}
                </code>
                <CopyButton
                  testId='agents-cli-copy-install'
                  value={installPreview}
                  label={t('cliSettings.install.copy')}
                  copiedLabel={t('cliSettings.install.copied')}
                />
              </div>
              <Button
                variant='outline'
                data-testid='agents-cli-guide'
                onClick={() => setGuideOpen(true)}
              >
                <BookOpenIcon />
                {t('cliSettings.install.guide')}
              </Button>
            </div>

            <div className='flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground'>
              <span>{t('cliSettings.builtInCommands')}</span>
              {CLI_BUILT_IN_COMMANDS.map((cmd) => (
                <code
                  key={cmd}
                  className='rounded border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground'
                >
                  {`${activeBin} ${cmd}`}
                </code>
              ))}
              <span>{t('cliSettings.excludedNote')}</span>
            </div>
          </div>
        </Card>

        <ModulesCard
          modules={settings.modules}
          activeBin={activeBin}
          draft={draft}
          editable={editable}
          onChange={setDraft}
        />

        {dirty ? (
          <div
            data-testid='agents-cli-save-bar'
            className='sticky bottom-3 z-10 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-card-foreground shadow-sm'
          >
            <AgTag tone='amber'>{t('cliSettings.unsaved.badge')}</AgTag>
            <span
              role='status'
              className='mr-auto text-sm text-muted-foreground'
            >
              {t('cliSettings.unsaved.message')}
            </span>
            <Button
              variant='outline'
              disabled={save.isPending}
              onClick={() => setDraft(saved)}
              data-testid='agents-cli-reset'
            >
              {t('cliSettings.unsaved.reset')}
            </Button>
            <Button
              disabled={save.isPending || binIssue !== null}
              onClick={submit}
              data-testid='agents-cli-save'
            >
              {t('cliSettings.unsaved.save')}
            </Button>
          </div>
        ) : null}
      </div>

      {guideOpen ? (
        <CliInstallDialog
          info={{
            enabled: settings.enabled,
            readOnly: settings.readOnly,
            allowed: info?.allowed ?? false,
            available: settings.available,
            source: settings.source,
            bin: settings.bin,
            displayName: settings.displayName,
            envPrefix: settings.envPrefix,
            version: settings.version,
            hasSkills: settings.hasSkills,
            canManage: info?.canManage ?? settings.canManage,
            canManageAccess: settings.canManage,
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

type GroupId = CliModuleView['category'];

function ModulesCard({
  modules,
  activeBin,
  draft,
  editable,
  onChange,
}: {
  readonly modules: readonly CliModuleView[];
  readonly activeBin: string;
  readonly draft: Draft;
  readonly editable: boolean;
  readonly onChange: (draft: Draft) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const [query, setQuery] = useState('');
  const open = modules.filter((module) => isChecked(draft, module)).length;
  const matcher = (text: string) => {
    const needle = text.trim().toLowerCase();
    return (module: CliModuleView) =>
      !needle ||
      [module.module, module.name, module.description].some((value) =>
        value.toLowerCase().includes(needle),
      ) ||
      module.commands.some(
        (cmd) =>
          cmd.command.toLowerCase().includes(needle) ||
          cmd.summary.toLowerCase().includes(needle),
      );
  };
  const searching = query.trim() !== '';
  const groups = (
    [
      ['business', t('cliSettings.modules.business')],
      ['system', t('cliSettings.modules.system')],
    ] as const
  ).map(([id, title]) => {
    const all = modules.filter((module) => module.category === id);
    return { id, title, all, shown: all.filter(matcher(query)) };
  });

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
    if (text.trim())
      setExpanded(
        groups
          .filter((group) => group.all.some(matcher(text)))
          .map((group) => group.id),
      );
  };

  const toggle = (module: CliModuleView, on: boolean) =>
    onChange({
      ...draft,
      excludedModules: toggled(draft.excludedModules, module.module, !on),
    });

  const toggleGroup = (group: readonly CliModuleView[], on: boolean) => {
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
    <Card className='gap-0 py-0' data-testid='agents-cli-modules'>
      <div className='flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4'>
        <div className='min-w-0 flex-1'>
          <div className='text-sm font-semibold'>
            {t('cliSettings.modules.title')}
          </div>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('cliSettings.modules.description')}
          </p>
        </div>
        <AgTag tone='blue' data-testid='agents-cli-open-count'>
          {t('cliSettings.modules.open', { open, total: modules.length })}
        </AgTag>
      </div>
      <div className='space-y-3 px-5 py-4'>
        {draft.readOnly ? (
          <Alert data-testid='agents-cli-read-only-banner'>
            <TriangleAlertIcon />
            <AlertDescription>
              {t('cliSettings.modules.readOnlyBanner')}
            </AlertDescription>
          </Alert>
        ) : null}
        {modules.length === 0 ? null : (
          <InputGroup className='max-w-xs'>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              data-testid='agents-cli-module-search'
              value={query}
              placeholder={t('cliSettings.modules.search')}
              aria-label={t('cliSettings.modules.search')}
              onChange={(event) => search(event.target.value)}
            />
            {query ? (
              <InputGroupAddon align='inline-end'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-xs'
                  aria-label={t('cliSettings.modules.clearSearch')}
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
            title={t('cliSettings.modules.empty')}
            description={t('cliSettings.modules.emptyHint')}
          />
        ) : visible.length === 0 ? (
          <ListNoResults
            density='inline'
            description={t('cliSettings.modules.noMatch')}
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
                  data-testid={`agents-cli-group-${group.id}`}
                  className='overflow-hidden rounded-lg border not-last:border-b'
                >
                  <AccordionHeader className='items-center gap-3 bg-muted/60 px-3'>
                    <Checkbox
                      data-testid={`agents-cli-group-${group.id}-checkbox`}
                      aria-label={group.title}
                      checked={checked === group.all.length}
                      indeterminate={checked > 0 && checked < group.all.length}
                      disabled={!editable || searching}
                      onCheckedChange={(on) => toggleGroup(group.all, on)}
                    />
                    <AccordionTrigger className='gap-3 rounded-none py-2.5'>
                      <span className='flex-1 text-sm font-semibold'>
                        {group.title}
                      </span>
                      <span className='shrink-0 text-xs font-normal text-muted-foreground'>
                        {t('cliSettings.modules.groupOpen', {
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
                        activeBin={activeBin}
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
        <p className='text-xs text-muted-foreground'>
          {t('cliSettings.securityHint')}
        </p>
      </div>
    </Card>
  );
}

function ModuleRow({
  module,
  activeBin,
  checked,
  readOnly,
  editable,
  onToggle,
}: {
  readonly module: CliModuleView;
  readonly activeBin: string;
  readonly checked: boolean;
  readonly readOnly: boolean;
  readonly editable: boolean;
  readonly onToggle: (on: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(NS);
  const [expanded, setExpanded] = useState(false);
  const available = module.commands.filter(
    (command) => !readOnly || command.readOnly,
  ).length;
  const id = `agents-cli-module-${module.module}`;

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
        <Label
          htmlFor={`${id}-checkbox`}
          className='min-w-0 flex-1 cursor-pointer font-normal'
        >
          <span className='flex flex-wrap items-baseline gap-x-2'>
            <span className='text-sm font-medium'>{module.name}</span>
            <code className='font-mono text-xs text-muted-foreground'>
              {module.module}
            </code>
          </span>
        </Label>
        {checked ? null : (
          <AgTag tone='grey'>{t('cliSettings.modules.blocked')}</AgTag>
        )}
        <span className='shrink-0 text-xs text-muted-foreground'>
          {t('cliSettings.modules.commandCount', { count: available })}
        </span>
        <Button
          variant='ghost'
          size='sm'
          className='text-muted-foreground'
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? t('cliSettings.modules.hideCommands')
            : t('cliSettings.modules.viewCommands')}
        </Button>
      </div>
      {expanded ? (
        <div className='bg-muted/30 px-10 pb-3'>
          <div className='divide-y rounded-md border bg-card'>
            {module.commands.map((command) => (
              <CommandRow
                key={command.commandId}
                activeBin={activeBin}
                command={command}
                blocked={readOnly && !command.readOnly}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** One CLI command row inside an expanded module, showing live `<bin> <subcommand>`, summary and read/write badge. */
function CommandRow({
  activeBin,
  command,
  blocked,
}: {
  readonly activeBin: string;
  readonly command: CliCommandSummary;
  readonly blocked: boolean;
}): ReactElement {
  const { t } = useTranslation(NS);
  return (
    <div
      data-testid={`agents-cli-command-${command.commandId}`}
      data-blocked={blocked || undefined}
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs',
        blocked && 'opacity-60',
      )}
    >
      <code
        className={cn(
          'shrink-0 font-mono text-foreground',
          blocked && 'line-through',
        )}
      >
        {`${activeBin} ${command.command}`}
      </code>
      <span className='min-w-0 flex-1 truncate text-muted-foreground'>
        {command.summary}
      </span>
      <AgTag
        tone={command.readOnly ? 'green' : 'amber'}
        className='shrink-0 px-1.5 text-xs'
      >
        {command.readOnly
          ? t('cliSettings.modules.read')
          : t('cliSettings.modules.write')}
      </AgTag>
    </div>
  );
}
