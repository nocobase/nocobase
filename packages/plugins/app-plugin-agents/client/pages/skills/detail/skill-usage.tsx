/**
 * A skill's "Usage" tab: whether every agent gets it (the global defaults, for whoever manages skills), the online
 * agents that load it, with adding it to another or removing it from one (each saves that agent's own skill list
 * against its revision), and every other place it is attached, such as an application's projects.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';
import { useContext, type ReactElement } from 'react';
import { Link } from 'react-router';

import type { AgentView } from '../../../../shared/agents.js';
import { MAX_ONLINE_SKILLS } from '../../../../shared/online-agents.js';
import type { SkillView } from '../../../../shared/skills.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgentAvatar } from '../../../components/agent-avatar.js';
import { AgTag } from '../../../components/ag-tag.js';
import { Button } from '../../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu.js';
import { Skeleton } from '../../../components/ui/skeleton.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import {
  scopeOf,
  useText,
  useVocabulary,
} from '../../../hooks/use-vocabulary.js';
import { SkillSettingsContext } from '../../../lib/skill-settings-context.js';
import { SkillMountToggle } from '../../../lib/skill-settings.js';

export function SkillUsage({
  skill,
  canManage,
}: {
  readonly skill: SkillView;
  /** Managing skills: the global and application mounts. */
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const extra = useContext(SkillSettingsContext);
  const others = skill.attachments.filter((item) => item.scope !== 'global');
  return (
    <div className='max-w-3xl space-y-4' data-testid='skill-usage'>
      {canManage && extra?.showGlobalMount?.(skill) !== false ? (
        <div className='rounded-lg border bg-card p-4'>
          <SkillMountToggle
            skillId={skill.id}
            queryKey={agentsKeys.scopeSkills('global', 'default')}
            load={() => api.scopeSkills('global', 'default')}
            save={(ids) => api.setScopeSkills('global', 'default', ids)}
            title={t('skillsPage.usage.globalTitle')}
            description={t('skillsPage.usage.globalHint')}
          />
        </div>
      ) : null}
      <SkillAgents skill={skill} />
      {others.length > 0 || (canManage && extra) ? (
        <section
          className='overflow-hidden rounded-lg border bg-card'
          aria-labelledby='ag-skill-usage-others'
        >
          <div className='p-4'>
            <h2 id='ag-skill-usage-others' className='text-sm font-medium'>
              {t('skillsPage.usage.others')}
            </h2>
            <p className='text-sm text-muted-foreground'>
              {t('skillsPage.usage.othersHint')}
            </p>
          </div>
          {others.length > 0 ? <Attachments skill={skill} /> : null}
          {canManage && extra ? (
            <div className='border-t p-4'>
              <extra.Settings skillId={skill.id} skill={skill} />
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/** The online agents that load it, and adding it to or removing it from one the caller may change. */
function SkillAgents({ skill }: { readonly skill: SkillView }): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const text = useText();
  const queryClient = useQueryClient();
  const agents = useQuery({
    queryKey: agentsKeys.allAgents,
    queryFn: () => api.agents({ include: 'online' }),
  });
  const online = (agents.data ?? []).filter(
    (agent) => agent.source === 'online' && agent.online,
  );
  const loading = online.filter((agent) =>
    agent.online?.skills.includes(skill.id),
  );
  const addable = online.filter(
    (agent) =>
      agent.canEdit &&
      !agent.online?.skills.includes(skill.id) &&
      (agent.online?.skills.length ?? 0) < MAX_ONLINE_SKILLS,
  );
  const nameOf = (agent: AgentView) => text(agent.nameText, agent.name);
  const change = useMutation({
    mutationFn: ({
      agent,
      add,
    }: {
      readonly agent: AgentView;
      readonly add: boolean;
    }) => {
      const current = agent.online?.skills ?? [];
      return api.updateAgent(agent.id, {
        online: {
          skills: add
            ? [...current, skill.id]
            : current.filter((id) => id !== skill.id),
        },
        expectedRevision: agent.revision,
      });
    },
    onSuccess: (_, { agent, add }) => {
      notify.success(
        t(add ? 'skillsPage.usage.added' : 'skillsPage.usage.removed', {
          name: nameOf(agent),
        }),
      );
    },
    onError: (error) => notify.error(error),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: agentsKeys.skills });
    },
  });
  return (
    <section
      className='overflow-hidden rounded-lg border bg-card'
      aria-labelledby='ag-skill-usage-agents'
    >
      <div className='flex items-start justify-between gap-3 p-4'>
        <div className='min-w-0'>
          <h2 id='ag-skill-usage-agents' className='text-sm font-medium'>
            {t('skillsPage.usage.agents')}
          </h2>
          <p className='text-sm text-muted-foreground'>
            {t('skillsPage.usage.agentsHint')}
          </p>
        </div>
        {online.some((agent) => agent.canEdit) ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='outline'
                  size='sm'
                  disabled={change.isPending}
                />
              }
            >
              <PlusIcon data-icon='inline-start' />
              {t('skillsPage.usage.add')}
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              {addable.length === 0 ? (
                <DropdownMenuItem disabled>
                  {t('skillsPage.usage.noneToAdd')}
                </DropdownMenuItem>
              ) : (
                addable.map((agent) => (
                  <DropdownMenuItem
                    key={agent.id}
                    onClick={() => change.mutate({ agent, add: true })}
                  >
                    <AgentAvatar name={nameOf(agent)} size='sm' />
                    {nameOf(agent)}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {!agents.data ? (
        <div className='border-t p-4'>
          <Skeleton className='h-8 w-full' />
        </div>
      ) : loading.length === 0 ? (
        <p className='border-t px-4 py-3 text-sm text-muted-foreground'>
          {t('skillsPage.usage.noAgents')}
        </p>
      ) : (
        <ul className='divide-y border-t'>
          {loading.map((agent) => (
            <li
              key={agent.id}
              data-testid={`skill-usage-agent-${agent.id}`}
              className='flex items-center gap-3 px-4 py-2.5'
            >
              <AgentAvatar name={nameOf(agent)} size='sm' />
              <span className='min-w-0 flex-1 truncate text-sm'>
                {nameOf(agent)}
              </span>
              <span className='text-xs text-muted-foreground'>
                {t('skillsPage.usage.online')}
              </span>
              {agent.canEdit ? (
                <Button
                  variant='ghost'
                  size='sm'
                  disabled={change.isPending}
                  aria-label={t('skillsPage.usage.removeFrom', {
                    name: nameOf(agent),
                  })}
                  onClick={() => change.mutate({ agent, add: false })}
                >
                  {t('skillsPage.usage.remove')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Its other attachments, with application-provided names and links respecting visibility. */
function Attachments({ skill }: { readonly skill: SkillView }): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const vocabulary = useVocabulary();
  return (
    <ul className='divide-y border-t'>
      {skill.attachments
        .filter((item) => item.scope !== 'global')
        .map((item) => (
          <li
            key={`${item.scope}:${item.scopeId}`}
            className='flex items-center gap-3 px-4 py-2.5 text-sm'
          >
            <span className='min-w-0 flex-1 truncate font-mono'>
              {item.href && item.name ? (
                <Link className='hover:underline' to={item.href}>
                  {item.name}
                </Link>
              ) : (
                (item.name ?? t('skills.unavailableTarget'))
              )}
            </span>
            <AgTag tone='grey'>
              {text(scopeOf(vocabulary, item.scope)?.title, item.scope)}
            </AgTag>
          </li>
        ))}
    </ul>
  );
}
