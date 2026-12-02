/**
 * An agent's settings, in a sheet the Agent page opens from its row: one page, the same for both kinds. Its name,
 * what it is good at, its source (read-only: a Chat Agent's model service, model, API key state and a connection
 * test; a Coding Agent's tool, model and the runtimes it can run on now), its reasoning effort and who may chat with
 * it, then what only its kind has (web search for a Chat Agent, whose sandbox is always on; the three permission
 * levels for a Coding Agent), whether it is enabled, and Delete for a Chat Agent. Who does not manage agents reads the
 * same page, unchangeable. A Coding Agent needs a description to be enabled; the server refuses one without it too.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import { DEFAULT_TOOL_POLICY, type AgentView } from '../../../shared/agents.js';
import type { ModelCheck } from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Switch } from '../../components/ui/switch.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { ChatRolesField, EffortField } from './agent-fields.js';
import { KindBadge } from './agent-kind.js';
import {
  kindOf,
  modelIdOf,
  sourceTitle,
  useWhere,
} from './agent-kind-utils.js';
import {
  chatRolesMissing,
  chatRolesValue,
  DEFAULT_EFFORT,
  type ChatRolesValue,
} from './agent-settings.js';
import { GoodAtTemplates } from './good-at-templates.js';

export interface AgentDialogProps {
  readonly agent: AgentView | null;
  readonly onClose: () => void;
}

export function AgentDialog({
  agent,
  onClose,
}: AgentDialogProps): ReactElement {
  return (
    <Sheet
      open={agent !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[640px]'
        data-testid='agent-dialog'
      >
        {agent ? (
          <AgentForm key={agent.id} agent={agent} onClose={onClose} />
        ) : (
          <SheetTitle className='sr-only'>Agent</SheetTitle>
        )}
      </SheetContent>
    </Sheet>
  );
}

type PermissionMode = 'plan' | 'acceptEdits' | 'bypass';
const PERMISSION_MODES: readonly PermissionMode[] = [
  'plan',
  'acceptEdits',
  'bypass',
];

function permissionOf(agent: AgentView): PermissionMode {
  const mode: string =
    agent.toolPolicy?.permissionMode ?? DEFAULT_TOOL_POLICY.permissionMode;
  return PERMISSION_MODES.find((item) => item === mode) ?? 'acceptEdits';
}

/** The sheet's content for one agent, its fields starting from what the agent has. */
function AgentForm({
  agent,
  onClose,
}: {
  readonly agent: AgentView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const kind = kindOf(agent);
  const readOnly = !agent.canEdit;
  const [name, setName] = useState(agent.name);
  const [goodAt, setGoodAt] = useState(() => agent.description ?? '');
  const [effort, setEffort] = useState<string>(agent.effort ?? DEFAULT_EFFORT);
  const [enabled, setEnabled] = useState(agent.status !== 'disabled');
  const [roles, setRoles] = useState<ChatRolesValue>(() =>
    chatRolesValue(agent.chatRoles),
  );
  const [webSearch, setWebSearch] = useState(agent.chat?.webSearch ?? true);
  const [permission, setPermission] = useState<PermissionMode>(() =>
    permissionOf(agent),
  );
  const [submitted, setSubmitted] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
    // The chat panel's lists of agents.
    void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
  };

  const save = useMutation({
    mutationFn: (target: AgentView) =>
      api.updateAgent(target.id, {
        ...(name.trim() !== target.name ? { name: name.trim() } : {}),
        description: goodAt.trim() || null,
        effort: effort === DEFAULT_EFFORT ? null : effort,
        enabled,
        chatRoles: roles.audience === 'roles' ? [...roles.roles] : null,
        ...(kind === 'chat'
          ? { webSearch }
          : permission !== permissionOf(target)
            ? { permissionMode: permission }
            : {}),
        expectedRevision: target.revision,
      }),
    onSuccess: async (saved) => {
      // A pending list read must not replace the saved values before reopening.
      await queryClient.cancelQueries({ queryKey: agentsKeys.agents });
      queryClient.setQueryData<AgentView[]>(agentsKeys.agents, (current) =>
        current?.map((item) =>
          item.id === saved.id ? { ...item, ...saved } : item,
        ),
      );
      notify.success(t('agents.edit.done', { name: saved.name }));
      void refresh();
      onClose();
    },
    onError: (error) => notify.error(error),
  });

  const remove = useMutation({
    mutationFn: () => api.deleteAgent(agent.id),
    onSuccess: async () => {
      notify.success(t('agents.settings.deleted', { name: agent.name }));
      setDeleting(false);
      await refresh();
      onClose();
    },
    onError: (error) => notify.error(error),
  });

  // A Coding Agent takes work by what it is good at; a Chat Agent is picked by people and needs none.
  const missing = kind === 'coding' && enabled && goodAt.trim() === '';
  const rolesMissing = chatRolesMissing(roles);
  const subtitle =
    kind === 'chat'
      ? t('agents.source.chatSubtitle', { service: sourceTitle(agent) })
      : t('agents.source.codingSubtitle', { tool: sourceTitle(agent) });

  return (
    <>
      <SheetHeader className='shrink-0 border-b'>
        <SheetTitle className='flex min-w-0 items-center gap-2 pr-8'>
          <span className='truncate'>{agent.name}</span>
          <KindBadge kind={kind} />
        </SheetTitle>
        <SheetDescription>{subtitle}</SheetDescription>
      </SheetHeader>
      <form
        id='agent-dialog-form'
        className='min-h-0 flex-1 overflow-y-auto p-4'
        onSubmit={(event) => {
          event.preventDefault();
          if (readOnly) return;
          setSubmitted(true);
          if (missing || rolesMissing) return;
          save.mutate(agent);
        }}
      >
        <fieldset disabled={readOnly} className='contents'>
          <FieldGroup>
            {readOnly ? (
              <p
                className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'
                data-testid='agent-summary'
              >
                {t('agents.detail.readOnly')}
              </p>
            ) : null}
            <Field>
              <FieldLabel htmlFor='agent-name'>
                {t('agents.settings.name')}
              </FieldLabel>
              <Input
                id='agent-name'
                value={name}
                maxLength={200}
                onChange={(event) => setName(event.target.value)}
                data-testid='agent-name'
              />
            </Field>
            <Field data-invalid={submitted && missing ? true : undefined}>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <FieldLabel htmlFor='agent-good-at'>
                  {t('agents.columns.goodAt')}
                </FieldLabel>
                {kind === 'coding' && !readOnly ? (
                  <GoodAtTemplates
                    value={goodAt}
                    onChange={setGoodAt}
                    disabled={save.isPending}
                  />
                ) : null}
              </div>
              <Textarea
                id='agent-good-at'
                rows={3}
                value={goodAt}
                onChange={(event) => setGoodAt(event.target.value)}
                aria-invalid={submitted && missing ? true : undefined}
                data-testid='agent-good-at'
              />
              <FieldDescription>{t('agents.goodAtHint')}</FieldDescription>
              {submitted && missing ? (
                <FieldError>{t('agents.enable.goodAtRequired')}</FieldError>
              ) : null}
            </Field>
            <Field>
              <FieldLabel>{t('agents.source.label')}</FieldLabel>
              {kind === 'chat' ? (
                <ChatSource agent={agent} />
              ) : (
                <CodingSource agent={agent} />
              )}
              <FieldDescription>{t('agents.source.readOnly')}</FieldDescription>
            </Field>
            <div className='grid gap-4 sm:grid-cols-2'>
              {agent.efforts.length > 0 ? (
                <EffortField
                  id='agent-effort'
                  efforts={agent.efforts}
                  value={effort}
                  onChange={setEffort}
                  defaultLabel={
                    kind === 'chat'
                      ? t('agents.effortModelDefault')
                      : t('agents.effort.default')
                  }
                  disabled={readOnly}
                />
              ) : null}
              <ChatRolesField
                id='agent-chat-roles-select'
                value={roles}
                onChange={setRoles}
                showError={submitted}
                disabled={readOnly}
              />
            </div>
            {kind === 'chat' ? (
              <Field>
                <FieldLabel>{t('agents.settings.capabilities')}</FieldLabel>
                <div className='divide-y rounded-lg border'>
                  <label className='flex items-center gap-3 px-3 py-2.5'>
                    <span className='min-w-0 flex-1'>
                      <span className='block'>
                        {t('agents.settings.webSearch')}
                      </span>
                      <span className='block text-xs text-muted-foreground'>
                        {t('agents.settings.webSearchHint')}
                      </span>
                    </span>
                    <Switch
                      checked={webSearch}
                      disabled={readOnly}
                      onCheckedChange={(checked: boolean) =>
                        setWebSearch(checked)
                      }
                      aria-label={t('agents.settings.webSearch')}
                      data-testid='agent-web-search'
                    />
                  </label>
                  <div className='px-3 py-2.5'>
                    <span className='block'>
                      {t('agents.settings.sandbox')}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      {t('agents.settings.sandboxHint')}
                    </span>
                  </div>
                </div>
              </Field>
            ) : (
              <Field>
                <FieldLabel id='agent-permission-label'>
                  {t('agents.settings.permission')}
                </FieldLabel>
                <Tabs
                  value={permission}
                  onValueChange={(value) => {
                    if (
                      !readOnly &&
                      PERMISSION_MODES.includes(value as PermissionMode)
                    )
                      setPermission(value as PermissionMode);
                  }}
                >
                  <TabsList aria-labelledby='agent-permission-label'>
                    {PERMISSION_MODES.map((mode) => (
                      <TabsTrigger
                        key={mode}
                        value={mode}
                        disabled={readOnly}
                        data-testid={`agent-permission-${mode}`}
                      >
                        {t(`agents.settings.permissions.${mode}`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                <FieldDescription>
                  {t(`agents.settings.permissionHints.${permission}`)}
                </FieldDescription>
              </Field>
            )}
            <p className='text-sm text-muted-foreground'>
              {t('agents.settings.actionsNote')}{' '}
              <Link
                to={`${SYSTEM_SETTINGS_ROUTE_PATH}/roles`}
                className='text-primary underline-offset-4 hover:underline'
              >
                {t('agents.settings.rolesLink')}
              </Link>
              {t('agents.settings.skillsNote')}{' '}
              <Link
                to={`${SYSTEM_SETTINGS_ROUTE_PATH}/skills`}
                className='text-primary underline-offset-4 hover:underline'
              >
                {t('agents.settings.skillsLink')}
              </Link>
            </p>
            <Field orientation='horizontal'>
              <Switch
                id='agent-enabled'
                checked={enabled}
                disabled={readOnly}
                onCheckedChange={(checked: boolean) => setEnabled(checked)}
              />
              <FieldLabel htmlFor='agent-enabled'>
                {t('agents.edit.enabled')}
              </FieldLabel>
            </Field>
            {agent.personalOnly ? (
              <p className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'>
                {t('agents.enable.personalOnly')}
              </p>
            ) : null}
          </FieldGroup>
        </fieldset>
      </form>
      {readOnly ? null : (
        <div className='flex shrink-0 items-center justify-end gap-2 border-t p-4'>
          {agent.canDelete ? (
            <Button
              variant='ghost'
              type='button'
              className='mr-auto text-destructive hover:text-destructive'
              onClick={() => setDeleting(true)}
              data-testid='agent-delete'
            >
              <Trash2Icon />
              {t('agents.settings.delete')}
            </Button>
          ) : null}
          <Button variant='outline' type='button' onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            type='submit'
            form='agent-dialog-form'
            disabled={save.isPending}
            data-testid='agent-dialog-save'
          >
            {t('actions.save')}
          </Button>
        </div>
      )}
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('agents.settings.deleteTitle', { name: agent.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('agents.settings.deleteDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
              data-testid='agent-delete-confirm'
            >
              {t('agents.settings.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SourceBox({
  label,
  title,
  model,
  children,
}: {
  readonly label: string;
  readonly title: string;
  readonly model: string | null;
  readonly children?: ReactElement | null;
}): ReactElement {
  return (
    <div
      className='divide-y rounded-lg border bg-muted/30'
      data-testid='agent-dialog-source'
    >
      <div className='flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 px-3 py-2.5'>
        <span className='text-muted-foreground'>{label}</span>
        <span className='font-medium'>{title}</span>
        {model ? (
          <span
            className='font-mono text-sm break-all text-muted-foreground'
            data-testid='agent-dialog-model'
          >
            {model}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function ChatSource({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const [result, setResult] = useState<ModelCheck | null>(null);
  const check = useMutation({
    mutationFn: () =>
      api.checkConnection({
        service: agent.chat?.modelService ?? '',
        model: agent.chat?.model ?? '',
        kind: 'chat',
      }),
    onSuccess: setResult,
    onError: (error) =>
      setResult({
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      }),
  });
  const unavailable =
    agent.serviceTitle === null ||
    agent.unusable === 'serviceUnavailable' ||
    agent.unusable === 'modelUnavailable';
  const state = result
    ? result.ok
      ? { ok: true, text: t('agents.source.testOk') }
      : {
          ok: false,
          text: t('agents.source.testFailed', {
            message: result.message ?? '',
          }),
        }
    : unavailable
      ? {
          ok: false,
          text:
            agent.serviceTitle === null
              ? t('agents.source.gone')
              : t(`agents.source.${agent.unusable}`, {
                  service: sourceTitle(agent),
                }),
        }
      : { ok: true, text: t('agents.source.keySet') };
  return (
    <SourceBox
      label={t('agents.source.service')}
      title={sourceTitle(agent)}
      model={agent.chat?.model ?? null}
    >
      <div className='flex flex-wrap items-center gap-3 px-3 py-2'>
        <span className='flex min-w-0 flex-1 items-center gap-2 text-sm'>
          <span
            aria-hidden='true'
            className={
              state.ok
                ? 'size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.16_150)]'
                : 'size-1.5 shrink-0 rounded-full bg-orange-500'
            }
          />
          <span className='break-words' data-testid='agent-connection'>
            {state.text}
          </span>
        </span>
        <Button
          variant='outline'
          size='sm'
          type='button'
          disabled={check.isPending || agent.serviceTitle === null}
          onClick={() => check.mutate()}
          data-testid='agent-test-connection'
        >
          {t('agents.source.test')}
        </Button>
      </div>
    </SourceBox>
  );
}

function CodingSource({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation();
  const where = useWhere();
  const { runners } = agent;
  const online = runners.team + runners.personal > 0;
  return (
    <SourceBox
      label={t('agents.source.tool')}
      title={sourceTitle(agent)}
      model={modelIdOf(agent)}
    >
      <div className='flex flex-wrap items-center gap-2 px-3 py-2 text-sm'>
        <span
          aria-hidden='true'
          className={
            online
              ? 'size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.16_150)]'
              : 'size-1.5 shrink-0 rounded-full bg-muted-foreground/50'
          }
        />
        <span className='text-muted-foreground'>
          {t('agents.source.runners')}
        </span>
        <span>{where(agent)}</span>
        {runners.names.length ? (
          <span className='min-w-0 break-words text-muted-foreground'>
            {runners.names.join(', ')}
          </span>
        ) : null}
      </div>
    </SourceBox>
  );
}
