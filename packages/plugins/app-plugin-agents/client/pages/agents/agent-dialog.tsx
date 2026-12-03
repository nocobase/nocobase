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
import { copyText } from '@nocobase/app-client';
import { useMutation } from '@tanstack/react-query';
import { CopyIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import { DEFAULT_TOOL_POLICY, type AgentView } from '../../../shared/agents.js';
import type { ModelCheck } from '../../../shared/models.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldDescription,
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
import { KindBadge } from './agent-kind.js';
import {
  agentSnippet,
  kindOf,
  modelIdOf,
  sourceTitle,
  useWhere,
} from './agent-kind-utils.js';
import { useChatRoles, useRoleTitle } from './chat-roles.js';
import { useAgentText as useAgentVocabulary } from '../../hooks/use-vocabulary.js';

/** The agent's name or description in the reader's language. */
function useAgentText(agent: AgentView, field: 'name' | 'description'): string {
  const text = useAgentVocabulary();
  return field === 'name' ? text.name(agent) : (text.description(agent) ?? '');
}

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

/** The sheet's content for one agent: what the configuration says, shown and not changed. */
function AgentForm({
  agent,
  onClose,
}: {
  readonly agent: AgentView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const notify = useNotify();
  const kind = kindOf(agent);
  const effortLabel = agent.effort
    ? t(`agents.effort.${agent.effort}`, { defaultValue: agent.effort })
    : kind === 'chat'
      ? t('agents.effortModelDefault')
      : t('agents.effort.default');
  const permission = permissionOf(agent);
  const subtitle =
    kind === 'chat'
      ? t('agents.source.chatSubtitle', { service: sourceTitle(agent) })
      : t('agents.source.codingSubtitle', { tool: sourceTitle(agent) });
  const name = useAgentText(agent, 'name');
  const description = useAgentText(agent, 'description');

  return (
    <>
      <SheetHeader className='shrink-0 border-b'>
        <SheetTitle className='flex min-w-0 items-center gap-2 pr-8'>
          <span className='truncate'>{name}</span>
          <KindBadge kind={kind} />
        </SheetTitle>
        <SheetDescription>{subtitle}</SheetDescription>
      </SheetHeader>
      <div className='min-h-0 flex-1 overflow-y-auto p-4'>
        <fieldset disabled className='contents'>
          <FieldGroup>
            <p
              className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'
              data-testid='agent-summary'
            >
              {agent.definedBy === 'database'
                ? t('agents.config.legacyHint')
                : t('agents.config.readOnlyHint')}
            </p>
            <Field>
              <FieldLabel htmlFor='agent-name'>
                {t('agents.settings.name')}
              </FieldLabel>
              <Input
                id='agent-name'
                value={name}
                readOnly
                data-testid='agent-name'
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='agent-good-at'>
                {t('agents.columns.goodAt')}
              </FieldLabel>
              <Textarea
                id='agent-good-at'
                rows={3}
                value={description}
                readOnly
                data-testid='agent-good-at'
              />
              <FieldDescription>{t('agents.goodAtHint')}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>{t('agents.source.label')}</FieldLabel>
              {kind === 'chat' ? (
                <ChatSource agent={agent} />
              ) : (
                <CodingSource agent={agent} />
              )}
            </Field>
            <div className='grid gap-4 sm:grid-cols-2'>
              <Field className='min-w-0'>
                <FieldLabel htmlFor='agent-effort'>
                  {t('agents.columns.effort')}
                </FieldLabel>
                <Input
                  id='agent-effort'
                  value={effortLabel}
                  readOnly
                  data-testid='agent-effort'
                />
              </Field>
              <Field className='min-w-0'>
                <FieldLabel htmlFor='agent-chat-roles'>
                  {t('agents.chatRoles.label')}
                </FieldLabel>
                <ChatRolesText id='agent-chat-roles' roles={agent.chatRoles} />
              </Field>
            </div>
            {kind === 'chat' ? (
              <Field>
                <FieldLabel>{t('agents.settings.capabilities')}</FieldLabel>
                <div className='divide-y rounded-lg border'>
                  <div className='flex items-center gap-3 px-3 py-2.5'>
                    <span className='min-w-0 flex-1'>
                      <span className='block'>
                        {t('agents.settings.webSearch')}
                      </span>
                      <span className='block text-xs text-muted-foreground'>
                        {t('agents.settings.webSearchHint')}
                      </span>
                    </span>
                    <Switch
                      checked={agent.chat?.webSearch !== false}
                      disabled
                      aria-label={t('agents.settings.webSearch')}
                      data-testid='agent-web-search'
                    />
                  </div>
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
                <Tabs value={permission}>
                  <TabsList aria-labelledby='agent-permission-label'>
                    {PERMISSION_MODES.map((mode) => (
                      <TabsTrigger
                        key={mode}
                        value={mode}
                        disabled={mode !== permission}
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
                checked={agent.status !== 'disabled'}
                disabled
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
      </div>
      <div className='flex shrink-0 flex-wrap items-center justify-end gap-2 border-t p-4'>
        <span className='mr-auto text-xs text-muted-foreground'>
          {t('agents.config.whereToChange')}
        </span>
        <Button
          variant='outline'
          type='button'
          onClick={() => {
            void copyText(agentSnippet(agent)).then((copied) => {
              if (copied) notify.success(t('agents.config.copied'));
              else notify.error(new Error(t('agents.config.copyFailed')));
            });
          }}
          data-testid='agent-copy-config'
        >
          <CopyIcon />
          {t('agents.config.copy')}
        </Button>
        <Button
          type='button'
          onClick={onClose}
          data-testid='agent-dialog-close'
        >
          {t('actions.close')}
        </Button>
      </div>
    </>
  );
}

/** Who may chat with the agent, as text: every member, or the roles' titles. */
function ChatRolesText({
  id,
  roles,
}: {
  readonly id: string;
  readonly roles: readonly string[] | null;
}): ReactElement {
  const { t } = useTranslation();
  const known = useChatRoles();
  const title = useRoleTitle(known.data);
  return (
    <Input
      id={id}
      readOnly
      value={
        roles?.length
          ? roles.map(title).join(', ')
          : t('agents.chatRoles.everyone')
      }
      data-testid='agent-chat-roles'
    />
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
