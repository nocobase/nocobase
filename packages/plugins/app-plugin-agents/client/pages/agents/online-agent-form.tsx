/**
 * An online agent's settings, as its page edits them (`agent-page.tsx`) and a new one is written (`new-agent.tsx`): the
 * basics (name, purpose, opening examples), its model, instructions, abilities, skills and who may chat with it. The
 * draft is the form's whole state; `createInputOf` and `patchOf` turn it into what the server takes.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import type { ReasoningLevel } from '../../../shared/models.js';
import {
  MAX_ONLINE_INSTRUCTIONS,
  type OnlineAppDataMode,
} from '../../../shared/online-agents.js';
import { agentsKeys } from '../../api/keys.js';
import { AgentAvatar } from '../../components/agent-avatar.js';
import { AgMultiSelect } from '../../components/ag-multi-select.js';
import { SkillsSelect } from '../../components/skills-select.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Switch } from '../../components/ui/switch.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { AddServiceDialog } from '../models/add-service-dialog.js';
import { useChatRoles, useRoleTitle } from './chat-roles.js';
import {
  chatServicesOf,
  OPENER_KEYS,
  problemsOf,
  type OnlineDraft,
} from './drafts.js';

/** The thinking levels offered, weakest first; null is the provider's default. */
const THINKING: readonly ReasoningLevel[] = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
];
const DEFAULT = '__default__';
const NEW_SERVICE = '__new__';

export function OnlineAgentForm({
  draft,
  onChange,
  disabled,
  submitted,
}: {
  readonly draft: OnlineDraft;
  readonly onChange: (next: OnlineDraft) => void;
  readonly disabled: boolean;
  /** Show what is missing: the person tried to save. */
  readonly submitted: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const roles = useChatRoles();
  const roleTitle = useRoleTitle(roles.data);
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
  });
  const [addingService, setAddingService] = useState(false);
  const set = <K extends keyof OnlineDraft>(key: K, value: OnlineDraft[K]) =>
    onChange({ ...draft, [key]: value });
  const problems = submitted ? problemsOf(draft) : {};
  const offered = chatServicesOf(services.data);
  const current = offered.find(
    (item) => item.service.name === draft.modelService,
  );
  const effective = defaults.data?.effectiveChat;
  const serviceItems = [
    {
      value: DEFAULT,
      label: effective
        ? t('agentPage.form.followDefaultModel', {
            model: `${effective.serviceTitle} / ${effective.model}`,
          })
        : t('agentPage.form.noDefault'),
    },
    ...offered.map(({ service }) => ({
      value: service.name,
      label: service.title,
    })),
  ];
  const models = current?.models ?? [];
  const pickService = (name: string) => {
    const next = offered.find((item) => item.service.name === name);
    onChange({
      ...draft,
      modelService: next ? next.service.name : null,
      model: next ? (next.models[0] ?? null) : null,
    });
  };

  return (
    <div className='space-y-8'>
      <Section
        title={t('agentPage.form.basics')}
        hint={t('agentPage.form.basicsHint')}
      >
        <Row label={t('agentPage.form.name')} htmlFor='agent-name'>
          <div className='flex items-center gap-3'>
            <AgentAvatar name={draft.name} className='size-10 rounded-full' />
            <Input
              id='agent-name'
              value={draft.name}
              maxLength={100}
              disabled={disabled}
              aria-invalid={problems.name ? true : undefined}
              onChange={(event) => set('name', event.target.value)}
              data-testid='agent-form-name'
            />
          </div>
          {problems.name ? (
            <Error>{t('agentPage.form.nameRequired')}</Error>
          ) : null}
        </Row>
        <Row label={t('agentPage.form.purpose')} htmlFor='agent-purpose'>
          <Input
            id='agent-purpose'
            value={draft.description}
            maxLength={500}
            disabled={disabled}
            aria-invalid={problems.description ? true : undefined}
            onChange={(event) => set('description', event.target.value)}
            data-testid='agent-form-purpose'
          />
          <Hint>{t('agentPage.form.purposeHint')}</Hint>
          {problems.description ? (
            <Error>{t('agentPage.form.purposeRequired')}</Error>
          ) : null}
        </Row>
        <Row
          label={
            <>
              {t('agentPage.form.openers')}
              <span className='font-normal text-muted-foreground'>
                {` · ${t('agentPage.form.optional')}`}
              </span>
            </>
          }
        >
          <div className='space-y-2'>
            {draft.openers.map((opener, index) => (
              <Input
                key={OPENER_KEYS[index]}
                value={opener}
                maxLength={200}
                disabled={disabled}
                aria-label={t('agentPage.form.opener', { index: index + 1 })}
                onChange={(event) =>
                  set(
                    'openers',
                    draft.openers.map((item, at) =>
                      at === index ? event.target.value : item,
                    ),
                  )
                }
              />
            ))}
          </div>
          <Hint>{t('agentPage.form.openersHint')}</Hint>
        </Row>
      </Section>

      <Section
        title={t('agentPage.form.model')}
        hint={t('agentPage.form.modelHint')}
      >
        <div className='grid gap-4 sm:grid-cols-2'>
          <Row label={t('agentPage.form.service')} htmlFor='agent-service'>
            <Select
              items={serviceItems}
              value={draft.modelService ?? DEFAULT}
              disabled={disabled}
              onValueChange={(next: string | null) => {
                if (next === NEW_SERVICE) setAddingService(true);
                else pickService(next ?? DEFAULT);
              }}
            >
              <SelectTrigger
                id='agent-service'
                className='w-full'
                data-testid='agent-form-service'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {serviceItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
                <SelectSeparator />
                <SelectItem value={NEW_SERVICE}>
                  <PlusIcon />
                  {t('agentPage.form.newService')}
                </SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label={t('agentPage.form.modelName')} htmlFor='agent-model'>
            <Select
              items={
                current
                  ? models.map((model) => ({ value: model, label: model }))
                  : [{ value: DEFAULT, label: effective?.model ?? '—' }]
              }
              value={current ? (draft.model ?? '') : DEFAULT}
              disabled={disabled || !current}
              onValueChange={(next: string | null) =>
                next && current && set('model', next)
              }
            >
              <SelectTrigger
                id='agent-model'
                className='w-full font-mono text-xs'
                data-testid='agent-form-model'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {current ? (
                  models.map((model) => (
                    <SelectItem
                      key={model}
                      value={model}
                      className='font-mono text-xs'
                    >
                      {model}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value={DEFAULT}>
                    {effective?.model ?? '—'}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </Row>
        </div>
        <SwitchRow
          id='agent-allow-switch'
          label={t('agentPage.form.allowSwitch')}
          hint={t('agentPage.form.allowSwitchHint')}
          checked={draft.allowModelSwitch}
          disabled={disabled}
          onChange={(value) => set('allowModelSwitch', value)}
        />
        <InlineRow
          id='agent-thinking'
          label={t('agentPage.form.thinking')}
          hint={t('agentPage.form.thinkingHint')}
        >
          <Select
            items={[
              { value: DEFAULT, label: t('agentPage.form.thinkingDefault') },
              ...THINKING.map((level) => ({
                value: level,
                label: thinkingLabel(t, level),
              })),
            ]}
            value={draft.thinking ?? DEFAULT}
            disabled={disabled}
            onValueChange={(next: string | null) =>
              set(
                'thinking',
                !next || next === DEFAULT ? null : (next as ReasoningLevel),
              )
            }
          >
            <SelectTrigger id='agent-thinking' className='w-40'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DEFAULT}>
                {t('agentPage.form.thinkingDefault')}
              </SelectItem>
              {THINKING.map((level) => (
                <SelectItem key={level} value={level}>
                  {thinkingLabel(t, level)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </InlineRow>
      </Section>

      <Section
        title={t('agentPage.form.instructions')}
        hint={t('agentPage.form.instructionsHint')}
      >
        <div>
          <Textarea
            id='agent-instructions'
            aria-label={t('agentPage.form.instructions')}
            rows={8}
            value={draft.instructions}
            maxLength={MAX_ONLINE_INSTRUCTIONS}
            disabled={disabled}
            onChange={(event) => set('instructions', event.target.value)}
            className='font-mono text-xs'
            data-testid='agent-form-instructions'
          />
          <div className='mt-1 text-right text-xs text-muted-foreground tabular-nums'>
            {`${draft.instructions.length} / ${MAX_ONLINE_INSTRUCTIONS}`}
          </div>
        </div>
      </Section>

      <Section
        title={t('agentPage.form.abilities')}
        hint={t('agentPage.form.abilitiesHint')}
      >
        <div className='divide-y rounded-lg border'>
          <InlineRow
            id='agent-app-data'
            label={t('agentPage.form.appData')}
            hint={t('agentPage.form.appDataHint')}
            className='p-4'
          >
            <Select
              items={(['off', 'read', 'write'] as const).map((mode) => ({
                value: mode,
                label: t(`agentPage.form.appDataModes.${mode}`),
              }))}
              value={draft.appData}
              disabled={disabled}
              onValueChange={(next: string | null) =>
                next && set('appData', next as OnlineAppDataMode)
              }
            >
              <SelectTrigger
                id='agent-app-data'
                className='w-32'
                data-testid='agent-form-app-data'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['off', 'read', 'write'] as const).map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {t(`agentPage.form.appDataModes.${mode}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </InlineRow>
          <SwitchRow
            id='agent-web-search'
            label={t('agentPage.form.webSearch')}
            hint={t('agentPage.form.webSearchHint')}
            checked={draft.webSearch}
            disabled={disabled}
            onChange={(value) => set('webSearch', value)}
            className='p-4'
          />
          <SwitchRow
            id='agent-attachments'
            label={t('agentPage.form.attachments')}
            hint={t('agentPage.form.attachmentsHint')}
            checked={draft.attachments}
            disabled={disabled}
            onChange={(value) => set('attachments', value)}
            className='p-4'
          />
        </div>
      </Section>

      <Section
        title={t('agentPage.form.skills')}
        hint={t('agentPage.form.skillsHint')}
      >
        <SkillsSelect
          id='agent-skills'
          value={draft.skills}
          disabled={disabled}
          onChange={(skills) => set('skills', skills)}
        />
      </Section>

      <Section
        title={t('agentPage.form.chatRoles')}
        hint={t('agentPage.form.chatRolesHint')}
      >
        <RadioGroup
          aria-label={t('agentPage.form.chatRoles')}
          value={draft.audience}
          onValueChange={(value) =>
            set('audience', value === 'roles' ? 'roles' : 'everyone')
          }
          disabled={disabled}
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
          <Error>{t('agentPage.form.rolesRequired')}</Error>
        ) : null}
      </Section>
      {services.data ? (
        <AddServiceDialog
          open={addingService}
          services={services.data}
          onOpenChange={setAddingService}
          onAdded={(service) => {
            const chat = service.models.find((model) => model.kind === 'chat');
            if (chat)
              onChange({
                ...draft,
                modelService: service.name,
                model: chat.value,
              });
          }}
        />
      ) : null}
    </div>
  );
}

function thinkingLabel(
  t: (key: string, options?: Record<string, unknown>) => string,
  level: ReasoningLevel,
): string {
  return t(`agents.effort.${level === 'none' ? 'off' : level}`, {
    defaultValue: level,
  });
}

export function Section({
  title,
  hint,
  children,
}: {
  readonly title: string;
  readonly hint?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='space-y-4 border-b pb-8 last:border-b-0'>
      <div>
        <h2 className='text-base font-semibold'>{title}</h2>
        {hint ? <p className='text-sm text-muted-foreground'>{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Row({
  label,
  htmlFor,
  children,
}: {
  readonly label: ReactNode;
  readonly htmlFor?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='space-y-2'>
      <label htmlFor={htmlFor} className='block text-sm font-medium'>
        {label}
      </label>
      {children}
    </div>
  );
}

function InlineRow({
  id,
  label,
  hint,
  className,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${className ?? ''}`}
    >
      <div className='min-w-0'>
        <label htmlFor={id} className='block text-sm font-medium'>
          {label}
        </label>
        <p className='text-sm text-muted-foreground'>{hint}</p>
      </div>
      {children}
    </div>
  );
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
  className,
}: {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly onChange: (value: boolean) => void;
  readonly className?: string;
}): ReactElement {
  return (
    <InlineRow id={id} label={label} hint={hint} className={className}>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value: boolean) => onChange(value)}
      />
    </InlineRow>
  );
}

const Hint = ({ children }: { readonly children: ReactNode }): ReactElement => (
  <p className='text-sm text-muted-foreground'>{children}</p>
);

const Error = ({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement => (
  <p role='alert' className='text-sm text-destructive'>
    {children}
  </p>
);
