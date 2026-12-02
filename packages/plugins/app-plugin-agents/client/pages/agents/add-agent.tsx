/**
 * "Add agent": a sheet of three steps. Choose the type first. A Chat Agent then takes a model provider (with whether
 * it can answer, and a way to add one in place, which the Model services page lists too) and the chat models to add,
 * those that already have an agent marked "Added"; last, a card per model for what it is good at, its reasoning effort
 * and who may chat with it, and whether to enable them at once. A Coding Agent opens the available models drawer the
 * runtimes report (`available-models-drawer.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import type { AgentView } from '../../../shared/agents.js';
import {
  REASONING_LEVELS,
  type ModelServiceView,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { AgLoadError } from '../../components/ag-states.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Switch } from '../../components/ui/switch.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { ServiceDialog } from '../../online/service-editor.js';
import { serviceStatus } from '../../online/model.js';
import { ChatRolesField, EffortField } from './agent-fields.js';
import {
  chatRolesMissing,
  DEFAULT_EFFORT,
  type ChatRolesValue,
} from './agent-settings.js';
import { KindBadge } from './agent-kind.js';
import { AvailableModelsDrawer } from './available-models-drawer.js';

type Step = 'type' | 'models' | 'goodAt';
const STEPS: readonly Step[] = ['type', 'models', 'goodAt'];

interface Draft {
  readonly goodAt: string;
  readonly effort: string;
  readonly roles: ChatRolesValue;
}

const EMPTY_DRAFT: Draft = {
  goodAt: '',
  effort: DEFAULT_EFFORT,
  roles: { audience: 'everyone', roles: [] },
};

export function AddAgent({
  open,
  onClose,
  agents,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly agents: readonly AgentView[];
}): ReactElement {
  const { t } = useTranslation();
  const [coding, setCoding] = useState(false);
  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      >
        <SheetContent
          className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[640px]'
          data-testid='add-agent'
        >
          {open ? (
            <AddFlow
              agents={agents}
              onClose={onClose}
              onCoding={() => {
                onClose();
                setCoding(true);
              }}
            />
          ) : (
            <SheetTitle className='sr-only'>{t('agents.add.title')}</SheetTitle>
          )}
        </SheetContent>
      </Sheet>
      <AvailableModelsDrawer open={coding} onClose={() => setCoding(false)} />
    </>
  );
}

function Steps({ step }: { readonly step: Step }): ReactElement {
  const { t } = useTranslation();
  const current = STEPS.indexOf(step);
  return (
    <ol className='flex flex-wrap items-center gap-x-5 gap-y-1 text-sm'>
      {STEPS.map((value, index) => (
        <li
          key={value}
          className={cn(
            'flex items-center gap-2',
            index === current ? 'font-medium' : 'text-muted-foreground',
          )}
          aria-current={index === current ? 'step' : undefined}
        >
          <span
            className={cn(
              'flex size-5 items-center justify-center rounded-full text-xs',
              index < current
                ? 'text-[oklch(0.55_0.14_150)]'
                : index === current
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted',
            )}
          >
            {index < current ? <CheckIcon className='size-4' /> : index + 1}
          </span>
          {t(`agents.add.steps.${value}`)}
        </li>
      ))}
    </ol>
  );
}

/** Whether a service can answer: enabled, with a key when its provider needs one. */
function serviceState(
  service: ModelServiceView,
): 'ok' | 'disabled' | 'keyMissing' {
  const status = serviceStatus(service);
  return status === 'off'
    ? 'disabled'
    : status === 'noKey'
      ? 'keyMissing'
      : 'ok';
}

function AddFlow({
  agents,
  onClose,
  onCoding,
}: {
  readonly agents: readonly AgentView[];
  readonly onClose: () => void;
  readonly onCoding: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>('type');
  const [serviceName, setServiceName] = useState<string | null>(null);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [drafts, setDrafts] = useState<Readonly<Record<string, Draft>>>({});
  const [enable, setEnable] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [creatingService, setCreatingService] = useState<
    readonly string[] | null
  >(null);
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
    enabled: step !== 'type',
  });
  const list = services.data ?? [];
  const service =
    list.find((item) => item.name === serviceName) ??
    list.find((item) => serviceState(item) === 'ok') ??
    list[0] ??
    null;
  const chatModels = (service?.models ?? []).filter(
    (model) => model.kind === 'chat',
  );
  const added = new Set(
    agents
      .filter((agent) => agent.chat?.modelService === service?.name)
      .map((agent) => agent.chat?.model),
  );
  const draftOf = (model: string): Draft => drafts[model] ?? EMPTY_DRAFT;
  const setDraft = (model: string, patch: Partial<Draft>) =>
    setDrafts((current) => ({
      ...current,
      [model]: { ...(current[model] ?? EMPTY_DRAFT), ...patch },
    }));

  const create = useMutation({
    mutationFn: () =>
      api.createChatAgents({
        modelService: service?.name ?? '',
        agents: selected.map((model) => {
          const draft = draftOf(model);
          return {
            model,
            description: draft.goodAt.trim() || null,
            effort: draft.effort === DEFAULT_EFFORT ? null : draft.effort,
            chatRoles:
              draft.roles.audience === 'roles' ? [...draft.roles.roles] : null,
            enabled: enable,
          };
        }),
      }),
    onSuccess: async (created) => {
      notify.success(t('agents.add.done', { count: created.length }));
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      // The chat panel's lists of Chat Agents.
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
      onClose();
    },
    onError: (error) => notify.error(error),
  });

  const title =
    step === 'type' ? t('agents.add.title') : t('agents.add.chatTitle');
  let body: ReactElement;
  let footer: ReactElement | null = null;
  if (step === 'type') {
    body = (
      <div className='space-y-3'>
        <p className='text-sm text-muted-foreground'>
          {t('agents.add.typeQuestion')}
        </p>
        {(['chat', 'coding'] as const).map((kind) => (
          <button
            key={kind}
            type='button'
            className='flex w-full flex-col gap-1 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
            data-testid={`agents-add-${kind}`}
            onClick={() => (kind === 'chat' ? setStep('models') : onCoding())}
          >
            <span className='flex items-center gap-2 font-medium'>
              {t(`agents.kinds.${kind}`)}
              <KindBadge kind={kind} />
            </span>
            <span className='text-sm text-muted-foreground'>
              {t(
                kind === 'chat'
                  ? 'agents.kinds.chatHint'
                  : 'agents.kinds.codingHint',
              )}
            </span>
          </button>
        ))}
      </div>
    );
  } else if (step === 'models') {
    body =
      services.isError && !services.data ? (
        <AgLoadError
          title={t('agents.loadFailed')}
          error={services.error}
          onRetry={() => void services.refetch()}
        />
      ) : (
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor='add-agent-service'>
              {t('agents.add.service')}
            </FieldLabel>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <Select
                items={list.map((item) => ({
                  value: item.name,
                  label: item.title,
                }))}
                value={service?.name ?? null}
                onValueChange={(next: string | null) => {
                  setServiceName(next);
                  setSelected([]);
                }}
              >
                <SelectTrigger
                  id='add-agent-service'
                  className='w-full min-w-0 flex-1'
                  data-testid='add-agent-service'
                >
                  <SelectValue placeholder={t('agents.add.noServices')} />
                </SelectTrigger>
                <SelectContent>
                  {list.map((item) => (
                    <SelectItem key={item.name} value={item.name}>
                      <ServiceDot service={item} />
                      {item.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant='outline'
                type='button'
                onClick={() =>
                  setCreatingService(list.map((item) => item.name))
                }
                data-testid='add-agent-new-service'
              >
                <PlusIcon />
                {t('agents.add.newService')}
              </Button>
            </div>
            {service && serviceState(service) !== 'ok' ? (
              <p className='text-sm text-orange-600'>
                {t(`agents.add.serviceState.${serviceState(service)}`)}
              </p>
            ) : null}
            <FieldDescription>{t('agents.add.serviceHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>{t('agents.add.models')}</FieldLabel>
            {!service ? (
              <p className='text-sm text-muted-foreground'>
                {t('agents.add.noServices')}
              </p>
            ) : chatModels.length === 0 ? (
              <p className='text-sm text-muted-foreground'>
                {t('agents.add.noModels')}
              </p>
            ) : (
              <div className='divide-y rounded-lg border'>
                {chatModels.map((model) => {
                  const done = added.has(model.value);
                  const on = selected.includes(model.value);
                  return (
                    <label
                      key={model.value}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5',
                        done ? 'opacity-70' : 'cursor-pointer',
                      )}
                      data-testid={`add-agent-model-${model.value}`}
                    >
                      <Checkbox
                        checked={on}
                        disabled={done}
                        aria-label={model.label || model.value}
                        onCheckedChange={(checked: boolean) =>
                          setSelected((current) =>
                            checked
                              ? [...current, model.value]
                              : current.filter(
                                  (value) => value !== model.value,
                                ),
                          )
                        }
                      />
                      <span className='min-w-0 flex-1'>
                        <span className='block truncate'>
                          {model.label || model.value}
                        </span>
                        {model.label && model.label !== model.value ? (
                          <span className='block truncate font-mono text-xs text-muted-foreground'>
                            {model.value}
                          </span>
                        ) : null}
                      </span>
                      {done ? (
                        <span className='rounded-md bg-muted px-2 py-0.5 text-xs'>
                          {t('agents.add.added')}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            )}
          </Field>
        </FieldGroup>
      );
    footer = (
      <>
        <span className='mr-auto text-sm text-muted-foreground'>
          {t('agents.add.selected', { count: selected.length })}
        </span>
        <Button variant='outline' type='button' onClick={() => setStep('type')}>
          {t('agents.add.back')}
        </Button>
        <Button
          type='button'
          disabled={selected.length === 0}
          onClick={() => setStep('goodAt')}
          data-testid='add-agent-next'
        >
          {t('agents.add.next')}
        </Button>
      </>
    );
  } else {
    body = (
      <div className='space-y-4'>
        {selected.map((value) => {
          const model = chatModels.find((item) => item.value === value);
          const draft = draftOf(value);
          return (
            <div
              key={value}
              className='space-y-4 rounded-lg border p-4'
              data-testid={`add-agent-card-${value}`}
            >
              <div className='flex min-w-0 items-center gap-2'>
                <span className='truncate font-medium'>
                  {`${service?.title ?? ''} · ${model?.label || value}`}
                </span>
                <KindBadge kind='chat' />
              </div>
              <Field>
                <FieldLabel htmlFor={`add-agent-good-at-${value}`}>
                  {t('agents.columns.goodAt')}
                </FieldLabel>
                <Textarea
                  id={`add-agent-good-at-${value}`}
                  rows={3}
                  value={draft.goodAt}
                  onChange={(event) =>
                    setDraft(value, { goodAt: event.target.value })
                  }
                  data-testid={`add-agent-good-at-${value}`}
                />
                <FieldDescription>{t('agents.goodAtHint')}</FieldDescription>
              </Field>
              <div className='grid gap-4 sm:grid-cols-2'>
                <EffortField
                  id={`add-agent-effort-${value}`}
                  efforts={REASONING_LEVELS}
                  value={draft.effort}
                  onChange={(effort) => setDraft(value, { effort })}
                  defaultLabel={t('agents.effortModelDefault')}
                />
                <ChatRolesField
                  id={`add-agent-roles-${value}`}
                  value={draft.roles}
                  onChange={(roles) => setDraft(value, { roles })}
                  showError={submitted}
                />
              </div>
            </div>
          );
        })}
        <Field orientation='horizontal'>
          <Switch
            id='add-agent-enable'
            checked={enable}
            onCheckedChange={(checked: boolean) => setEnable(checked)}
          />
          <FieldLabel htmlFor='add-agent-enable'>
            {t('agents.add.enableNow')}
          </FieldLabel>
        </Field>
      </div>
    );
    footer = (
      <>
        <Button
          variant='outline'
          type='button'
          onClick={() => setStep('models')}
        >
          {t('agents.add.back')}
        </Button>
        <Button
          type='button'
          disabled={create.isPending}
          data-testid='add-agent-submit'
          onClick={() => {
            setSubmitted(true);
            if (
              selected.some((value) => chatRolesMissing(draftOf(value).roles))
            )
              return;
            create.mutate();
          }}
        >
          {t('agents.add.submit')}
        </Button>
      </>
    );
  }

  return (
    <>
      <SheetHeader className='shrink-0 gap-3 border-b'>
        <SheetTitle>{title}</SheetTitle>
        <Steps step={step} />
      </SheetHeader>
      <div className='min-h-0 flex-1 overflow-y-auto p-4'>{body}</div>
      {footer ? (
        <div className='flex shrink-0 items-center justify-end gap-2 border-t p-4'>
          {footer}
        </div>
      ) : null}
      <ServiceDialog
        open={creatingService !== null}
        service={null}
        services={list}
        canManage
        onOpenChange={(next) => {
          if (!next) void chooseAdded();
        }}
      />
    </>
  );

  /** Once the service dialog closes, chooses the service it added, read again with the list. */
  async function chooseAdded(): Promise<void> {
    const before = creatingService ?? [];
    setCreatingService(null);
    const fresh = (await services.refetch()).data ?? [];
    const added = fresh.find((item) => !before.includes(item.name));
    if (added) {
      setServiceName(added.name);
      setSelected([]);
    }
  }
}

function ServiceDot({
  service,
}: {
  readonly service: ModelServiceView;
}): ReactElement {
  const state = serviceState(service);
  return (
    <span
      aria-hidden='true'
      className={cn(
        'mr-1 inline-block size-1.5 shrink-0 rounded-full',
        state === 'ok' ? 'bg-[oklch(0.65_0.16_150)]' : 'bg-orange-500',
      )}
    />
  );
}
