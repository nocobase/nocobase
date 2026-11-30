/**
 * The settings of an agent on machines, on its page: its purpose, its tool and model (fixed once added), its default
 * reasoning effort, where it runs now, the team's default skills its runs get, and who may chat with it. Its name and
 * model come from the runtimes that report it.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import { AgMultiSelect } from '../../components/ag-multi-select.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Textarea } from '../../components/ui/textarea.js';
import { AgentActionsTab, AgentSkillsTab } from './agent-detail-tabs.js';
import { useChatRoles, useRoleTitle } from './chat-roles.js';
import { GoodAtTemplates } from './good-at-templates.js';
import { runnerProblemsOf, type RunnerDraft } from './drafts.js';
import { modelLabelOf } from './model.js';
import { Section } from './online-agent-form.js';

const DEFAULT = '__default__';

export function RunnerAgentForm({
  agent,
  name,
  draft,
  onChange,
  disabled,
  submitted,
}: {
  readonly agent: AgentView;
  readonly name: string;
  readonly draft: RunnerDraft;
  readonly onChange: (next: RunnerDraft) => void;
  readonly disabled: boolean;
  readonly submitted: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const roles = useChatRoles();
  const roleTitle = useRoleTitle(roles.data);
  const set = <K extends keyof RunnerDraft>(key: K, value: RunnerDraft[K]) =>
    onChange({ ...draft, [key]: value });
  const problems = submitted ? runnerProblemsOf(agent, draft) : {};
  const { runners } = agent;
  const effortItems = [
    { value: DEFAULT, label: t('agentPage.runner.effortDefault') },
    ...agent.efforts.map((value) => ({
      value,
      label: t(`agents.effort.${value}`, { defaultValue: value }),
    })),
  ];
  return (
    <div className='space-y-8'>
      <Section title={t('agentPage.form.basics')}>
        <div className='space-y-2'>
          <label htmlFor='agent-name' className='block text-sm font-medium'>
            {t('agentPage.form.name')}
          </label>
          <Input id='agent-name' value={name} disabled readOnly />
        </div>
        <div className='space-y-2'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <label htmlFor='agent-good-at' className='text-sm font-medium'>
              {t('agentPage.form.purpose')}
            </label>
            {disabled ? null : (
              <GoodAtTemplates
                value={draft.description}
                onChange={(value) => set('description', value)}
              />
            )}
          </div>
          <Textarea
            id='agent-good-at'
            rows={3}
            value={draft.description}
            disabled={disabled}
            aria-invalid={problems.description ? true : undefined}
            onChange={(event) => set('description', event.target.value)}
            data-testid='agent-good-at'
          />
          <p className='text-sm text-muted-foreground'>
            {t('agentPage.form.purposeHint')}
          </p>
          {problems.description ? (
            <p role='alert' className='text-sm text-destructive'>
              {t('agentPage.form.purposeRequired')}
            </p>
          ) : null}
        </div>
      </Section>

      <Section
        title={t('agentPage.runner.toolModel')}
        hint={t('agentPage.runner.toolModelHint')}
      >
        <p
          className='rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm break-words'
          data-testid='agent-dialog-model'
        >
          {modelLabelOf(agent, undefined, undefined).label ?? '—'}
        </p>
        {agent.efforts.length > 0 ? (
          <div className='flex items-center justify-between gap-4'>
            <label htmlFor='agent-effort' className='text-sm font-medium'>
              {t('agentPage.runner.effort')}
            </label>
            <Select
              items={effortItems}
              value={draft.effort ?? DEFAULT}
              disabled={disabled}
              onValueChange={(next: string | null) =>
                set('effort', !next || next === DEFAULT ? null : next)
              }
            >
              <SelectTrigger id='agent-effort' className='w-40'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {effortItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </Section>

      <Section
        title={t('agentPage.runner.where')}
        hint={t('agentPage.runner.whereHint')}
      >
        {runners.team + runners.personal === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('agentPage.runner.noRuntime')}
          </p>
        ) : (
          <div className='flex flex-wrap gap-2 text-sm'>
            {runners.team > 0 ? (
              <span className='rounded-md border px-2 py-1'>
                {`${t('agentPage.runner.team')} · ${t('agentPage.status.online', { count: runners.team })}`}
              </span>
            ) : null}
            {runners.personal > 0 ? (
              <span className='rounded-md border px-2 py-1'>
                {`${t('agentPage.runner.personal')} · ${t('agentPage.status.online', { count: runners.personal })}`}
              </span>
            ) : null}
            {runners.names.length > 0 ? (
              <span className='px-1 py-1 text-muted-foreground'>
                {runners.names.join('、')}
              </span>
            ) : null}
          </div>
        )}
      </Section>

      <Section title={t('agentPage.runner.actions')}>
        <AgentActionsTab agent={agent} />
      </Section>

      <Section
        title={t('agentPage.runner.skills')}
        hint={t('agentPage.runner.skillsHint')}
      >
        <AgentSkillsTab />
      </Section>

      <Section
        title={t('agentPage.form.chatRoles')}
        hint={t('agentPage.form.chatRolesHint')}
      >
        <RadioGroup
          aria-label={t('agentPage.form.chatRoles')}
          value={draft.audience}
          disabled={disabled}
          onValueChange={(value) =>
            set('audience', value === 'roles' ? 'roles' : 'everyone')
          }
        >
          <label className='flex items-center gap-2 text-sm'>
            <RadioGroupItem value='everyone' />
            {t('agentPage.form.everyone')}
          </label>
          <label className='flex items-center gap-2 text-sm'>
            <RadioGroupItem value='roles' />
            {t('agentPage.form.roles')}
          </label>
        </RadioGroup>
        {draft.audience === 'roles' ? (
          <AgMultiSelect
            aria-label={t('agentPage.form.roles')}
            options={(roles.data ?? []).map((role) => ({
              value: role.key,
              label: roleTitle(role.key),
            }))}
            value={draft.chatRoles}
            onChange={(next) => set('chatRoles', next)}
            placeholder={t('agentPage.form.rolesPlaceholder')}
            disabled={disabled}
          />
        ) : null}
        {problems.chatRoles ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('agentPage.form.rolesRequired')}
          </p>
        ) : null}
      </Section>
    </div>
  );
}
