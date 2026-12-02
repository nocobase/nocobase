/**
 * The tabs of an agent's details beside its settings: the business actions it may perform (the application's, the same
 * for every agent discovered from runners), the team's default skills every run of it gets, and its recent runs. Each
 * reads what the viewer may read; none of them changes anything.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { useQuery } from '@tanstack/react-query';
import { LockIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import type { AgentActionOption, AgentView } from '../../../shared/agents.js';
import { agentModelOf } from '../../../shared/model-catalog.js';
import { GLOBAL_SKILL_TARGET } from '../../../shared/skills.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import { TONE_CLASS } from '../../components/ag-tag-tones.js';
import { Badge } from '../../components/ui/badge.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { useAgentActions } from '../../lib/action-catalog.js';
import {
  compactDateTime,
  durationText,
  useFormatters,
} from '../../lib/format.js';
import { RUN_STATUS_TONE } from '../../lib/runs.js';
import { useRoleTitle, useChatRoles } from './chat-roles.js';

const Empty = ({ children }: { readonly children: string }): ReactElement => (
  <p className='text-sm text-muted-foreground'>{children}</p>
);

/** What an agent is, for a viewer who may not change it. */
export function AgentSummary({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const roles = useChatRoles();
  const roleTitle = useRoleTitle(roles.data);
  const rows: readonly (readonly [string, string])[] = [
    [
      t('agents.columns.goodAt'),
      agent.description ?? t('agents.goodAtMissing'),
    ],
    [t('agents.edit.model'), agentModelOf(agent).model ?? '—'],
    [
      t('agents.columns.effort'),
      agent.effort
        ? t(`agents.effort.${agent.effort}`, { defaultValue: agent.effort })
        : t('agents.effort.default'),
    ],
    [
      t('agents.chatRoles.label'),
      agent.chatRoles?.length
        ? agent.chatRoles.map(roleTitle).join(', ')
        : t('agents.chatRoles.everyone'),
    ],
    [
      t('agents.columns.state'),
      t(`agents.state.${agent.status === 'enabled' ? 'enabled' : 'disabled'}`),
    ],
  ];
  return (
    <div className='space-y-3' data-testid='agent-summary'>
      <p className='text-sm text-muted-foreground'>
        {t('agents.detail.readOnly')}
      </p>
      <dl className='grid gap-3 text-sm sm:grid-cols-[10rem_1fr]'>
        {rows.map(([label, value]) => (
          <div key={label} className='contents'>
            <dt className='text-muted-foreground'>{label}</dt>
            <dd className='whitespace-pre-wrap break-words'>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * A catalog text: an i18n key in its namespace, or a plain text the catalog carries as its own key with no namespace
 * (a plugin that registered a string rather than a translation); the fallback when absent.
 */
function useCatalogText(): (
  value: AgentActionOption['title'],
  fallback: string,
) => string {
  const text = useText();
  return (value, fallback) =>
    value && !value.ns ? value.key : text(value, fallback);
}

/** An action's label: its title, else the action key. */
function useActionLabel(): (option: AgentActionOption) => string {
  const text = useCatalogText();
  return (option) => text(option.title, option.key);
}

interface ActionGroup {
  readonly title: AgentActionOption['groupTitle'];
  readonly held: AgentActionOption[];
  readonly human: AgentActionOption[];
}

/**
 * The business actions the agent may perform, by group, within what the person who woke it may do; under each group the
 * actions only a person takes, whatever an agent is given; and a preview of what a chosen person could do through it.
 */
export function AgentActionsTab({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const text = useCatalogText();
  const label = useActionLabel();
  const options = useAgentActions(agent.actions);
  if (!options) return <Skeleton className='h-16' />;
  const held = new Set(agent.actions);
  const groups = new Map<string, ActionGroup>();
  for (const option of options) {
    const human = option.grantable === false;
    if (!human && !held.has(option.key)) continue;
    const group = groups.get(option.group) ?? {
      title: option.groupTitle,
      held: [],
      human: [],
    };
    (human ? group.human : group.held).push(option);
    groups.set(option.group, group);
  }
  const granted = options.filter((option) => held.has(option.key));
  return (
    <div className='space-y-4' data-testid='agent-actions'>
      <p className='text-sm text-muted-foreground'>
        {t('agents.detail.actionsHint')}{' '}
        <Link
          to={`${SYSTEM_SETTINGS_ROUTE_PATH}/roles`}
          className='text-primary underline-offset-4 hover:underline'
        >
          {t('agents.detail.actionsRoles')}
        </Link>
      </p>
      {groups.size === 0 ? (
        <Empty>{t('agents.detail.actionsNone')}</Empty>
      ) : (
        [...groups].map(([group, entry]) => (
          <section
            key={group}
            className='space-y-1.5'
            data-testid='agent-action-group'
          >
            <h3 className='text-sm font-medium'>{text(entry.title, group)}</h3>
            {entry.held.length > 0 ? (
              <ul className='flex flex-wrap gap-1.5'>
                {entry.held.map((option) => (
                  <li key={option.key}>
                    <AgTag
                      tone='blue'
                      title={
                        option.description
                          ? text(option.description, option.key)
                          : option.key
                      }
                    >
                      {label(option)}
                    </AgTag>
                  </li>
                ))}
              </ul>
            ) : null}
            {entry.human.length > 0 ? (
              <div
                className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'
                data-testid='agent-actions-human-only'
              >
                <span className='inline-flex items-center gap-1'>
                  <LockIcon className='size-3' aria-hidden='true' />
                  {t('agents.detail.actionsHumanOnly')}
                </span>
                {entry.human.map((option) => (
                  <AgTag
                    key={option.key}
                    tone='grey'
                    title={option.reason ? text(option.reason, '') : undefined}
                  >
                    {label(option)}
                  </AgTag>
                ))}
              </div>
            ) : null}
          </section>
        ))
      )}
      {granted.length > 0 ? (
        <AgentReachPreview agent={agent} granted={granted} />
      ) : null}
    </div>
  );
}

/** What a chosen person could do through the agent: its actions, struck through where their roles do not grant them. */
function AgentReachPreview({
  agent,
  granted,
}: {
  readonly agent: AgentView;
  readonly granted: readonly AgentActionOption[];
}): ReactElement {
  const { t } = useTranslation();
  const label = useActionLabel();
  const api = useAgentsApi();
  const [userId, setUserId] = useState<string | null>(null);
  const users = useQuery({
    queryKey: agentsKeys.users,
    queryFn: () => api.users(),
    retry: false,
  });
  const reach = useQuery({
    queryKey: agentsKeys.agentReach(agent.id, userId ?? ''),
    queryFn: () => api.agentReach(agent.id, userId ?? ''),
    enabled: userId !== null,
    retry: false,
  });
  const people = users.data ?? [];
  const person = people.find((user) => user.id === userId);
  const holds = new Set(reach.data?.actions ?? []);
  const missing = granted.filter((option) => !holds.has(option.key));
  return (
    <section
      className='space-y-2 rounded-lg border p-3'
      data-testid='agent-reach'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='text-sm font-medium'>{t('agents.detail.reachTitle')}</h3>
        <Select
          items={people.map((user) => ({ value: user.id, label: user.name }))}
          value={userId}
          onValueChange={(next: string | null) => setUserId(next)}
        >
          <SelectTrigger
            size='sm'
            className='w-48'
            aria-label={t('agents.detail.reachPick')}
          >
            <SelectValue placeholder={t('agents.detail.reachPick')} />
          </SelectTrigger>
          <SelectContent>
            {people.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!person ? (
        <p className='text-xs text-muted-foreground'>
          {t('agents.detail.reachHint')}
        </p>
      ) : reach.isError ? (
        <p className='text-xs text-muted-foreground'>
          {t('agents.detail.reachUnavailable')}
        </p>
      ) : !reach.data ? (
        <Skeleton className='h-6' />
      ) : (
        <>
          <ul className='flex flex-wrap gap-1.5'>
            {granted.map((option) => (
              <li key={option.key}>
                <AgTag
                  tone={holds.has(option.key) ? 'blue' : 'grey'}
                  className={holds.has(option.key) ? undefined : 'line-through'}
                  data-held={holds.has(option.key) ? '' : undefined}
                >
                  {label(option)}
                </AgTag>
              </li>
            ))}
          </ul>
          <p className='text-xs text-muted-foreground'>
            {missing.length === 0
              ? t('agents.detail.reachAll', { name: person.name })
              : missing.length === granted.length
                ? t('agents.detail.reachNone', { name: person.name })
                : t('agents.detail.reachSome', { name: person.name })}{' '}
            {missing.length > 0 ? (
              <Link
                to={`${SYSTEM_SETTINGS_ROUTE_PATH}/roles`}
                className='text-primary underline-offset-4 hover:underline'
              >
                {t('agents.detail.actionsRoles')}
              </Link>
            ) : null}
          </p>
        </>
      )}
    </section>
  );
}

/** The team's default skills: every run of every agent gets them. */
export function AgentSkillsTab(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const attached = useQuery({
    queryKey: [
      ...agentsKeys.skills,
      'attached',
      GLOBAL_SKILL_TARGET.scope,
      GLOBAL_SKILL_TARGET.scopeId,
    ],
    queryFn: () =>
      api.scopeSkills(GLOBAL_SKILL_TARGET.scope, GLOBAL_SKILL_TARGET.scopeId),
    retry: false,
  });
  const skills = useQuery({
    queryKey: agentsKeys.skills,
    queryFn: () => api.skills(),
    retry: false,
  });
  if (attached.isError || skills.isError)
    return <Empty>{t('agents.detail.skillsUnavailable')}</Empty>;
  if (!attached.data || !skills.data) return <Skeleton className='h-16' />;
  const ids = new Set(attached.data);
  const list = skills.data.filter((skill) => ids.has(skill.id));
  return (
    <div className='space-y-3' data-testid='agent-skills'>
      <p className='text-sm text-muted-foreground'>
        {t('agents.detail.skillsHint')}
      </p>
      {list.length === 0 ? (
        <Empty>{t('agents.detail.skillsNone')}</Empty>
      ) : (
        <ul className='divide-y rounded-md border'>
          {list.map((skill) => (
            <li key={skill.id} className='px-3 py-2 text-sm'>
              <div className='font-medium'>{skill.name}</div>
              <div className='line-clamp-2 text-muted-foreground'>
                {skill.description}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The agent's latest runs the viewer may see, newest first. */
export function AgentRunsTab({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement {
  const { t, i18n } = useTranslation();
  const api = useAgentsApi();
  const format = useFormatters();
  const query = { agentId, pageSize: 20 };
  const runs = useQuery({
    queryKey: ['agents', 'runs', 'agent', agentId],
    queryFn: () => api.runs(query),
  });
  if (runs.isError) return <Empty>{t('runs.loadFailed')}</Empty>;
  if (!runs.data) return <Skeleton className='h-16' />;
  if (runs.data.length === 0) return <Empty>{t('runs.empty')}</Empty>;
  return (
    <div className='rounded-lg border' data-testid='agent-runs'>
      <Table className='table-fixed'>
        <colgroup>
          <col />
          <col className='w-28' />
          <col className='w-28' />
          <col className='w-20' />
        </colgroup>
        <TableHeader>
          <TableRow>
            {['issue', 'status', 'started', 'duration'].map((key) => (
              <TableHead key={key}>
                {t(`runtimes.quota.runColumns.${key}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {runs.data.map((run) => (
            <TableRow key={run.id}>
              <TableCell
                className='truncate'
                title={`${run.subject.kind} · ${run.subject.id}`}
              >
                {run.subject.kind} · {run.subject.id}
              </TableCell>
              <TableCell>
                <Badge
                  variant='secondary'
                  className={TONE_CLASS[RUN_STATUS_TONE[run.status]]}
                >
                  <span
                    aria-hidden='true'
                    className='size-1.5 rounded-full bg-current'
                  />
                  {t(`runs.status.${run.status}`)}
                </Badge>
              </TableCell>
              <TableCell
                className='whitespace-nowrap text-xs text-muted-foreground'
                title={format.dateTime(run.startedAt ?? run.createdAt)}
              >
                {compactDateTime(run.startedAt ?? run.createdAt, i18n.language)}
              </TableCell>
              <TableCell className='text-xs tabular-nums'>
                {durationText(run.startedAt, run.finishedAt) ?? '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
