/**
 * The fields of an agent answering through a model service, on its own page (`api-agent-page.tsx`): name, purpose,
 * model, instructions, what it may do, its skills and whether it is offered. A manager of model services can add one
 * from the model drop-down without leaving the form; the new service's first chat model is then chosen.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import { agentsKeys } from '../../api/keys.js';
import { SkillsSelect } from '../../components/skills-select.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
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
import { useNotify } from '../../hooks/use-notify.js';
import { ServiceDialog } from '../../online/service-editor.js';
import {
  apiAgentsKey,
  useApiAgentName,
  type ApiAgent,
} from './api-agent-name.js';

const DEFAULT_MODEL = '__default__';
/** The drop-down's last entry: adds a model service instead of choosing a model. */
const NEW_SERVICE = '__newService__';

/** The fields of an agent answering through a model service: a new one (no `agent`) or an existing one. */
export function ApiAgentForm({
  agent,
  onDone,
}: {
  readonly agent: ApiAgent | null;
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const nameOf = useApiAgentName();
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const [name, setName] = useState(agent ? nameOf(agent) : '');
  const [description, setDescription] = useState(agent?.description ?? '');
  const [instructions, setInstructions] = useState(agent?.instructions ?? '');
  const [model, setModel] = useState(
    agent?.modelService && agent.model
      ? JSON.stringify([agent.modelService, agent.model])
      : DEFAULT_MODEL,
  );
  const [capabilities, setCapabilities] = useState(
    agent?.capabilities ?? {
      webSearch: false,
      attachments: true,
      appData: true,
    },
  );
  const [skillIds, setSkillIds] = useState<string[]>([
    ...(agent?.skillIds ?? []),
  ]);
  const [enabled, setEnabled] = useState(
    agent ? agent.status === 'enabled' : true,
  );
  const [nameMissing, setNameMissing] = useState(false);
  const canAddService = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  const [addingService, setAddingService] = useState(false);
  // The services there were when adding one began: the one that appears after it is the new one.
  const knownServices = useRef<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const known = knownServices.current;
    if (addingService || !known || !services.data) return;
    const added = services.data.find(
      (service) => service.enabled && !known.has(service.name),
    );
    if (!added) return;
    knownServices.current = null;
    const first = added.models.find(
      (option) => (option.kind ?? 'chat') === 'chat',
    );
    if (first) setModel(JSON.stringify([added.name, first.value]));
  }, [addingService, services.data]);

  const options = [
    { value: DEFAULT_MODEL, label: t('agents.api.defaultModel') },
    ...(services.data ?? [])
      .filter((service) => service.enabled)
      .flatMap((service) =>
        service.models
          .filter((option) => (option.kind ?? 'chat') === 'chat')
          .map((option) => ({
            value: JSON.stringify([service.name, option.value]),
            label: `${service.title} · ${option.label ?? option.value}`,
          })),
      ),
  ];

  const save = useMutation({
    mutationFn: async (restore: boolean) => {
      const [modelService, modelId] =
        model === DEFAULT_MODEL
          ? [null, null]
          : (JSON.parse(model) as [string, string]);
      if (agent && restore)
        return api.updateAgent(agent.id, {
          restoreDefaults: true,
          expectedRevision: agent.revision,
        });
      const fields = {
        name: name.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        modelService,
        model: modelId,
        capabilities,
        skillIds,
      };
      return agent
        ? api.updateAgent(agent.id, {
            ...fields,
            ...(agent.builtIn ? {} : { enabled }),
            expectedRevision: agent.revision,
          })
        : api.createOnlineAgent({ ...fields, enabled });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: apiAgentsKey });
      notify.success(agent ? t('agents.api.saved') : t('agents.api.created'));
      onDone();
    },
    onError: (error) => notify.error(error),
  });

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!name.trim()) {
      setNameMissing(true);
      return;
    }
    save.mutate(false);
  }

  const flag = (key: keyof typeof capabilities) => (
    <Field orientation='horizontal' key={key}>
      <Switch
        id={`api-agent-${key}`}
        checked={capabilities[key]}
        onCheckedChange={(checked) =>
          setCapabilities((current) => ({ ...current, [key]: checked }))
        }
      />
      <FieldContent>
        <FieldLabel htmlFor={`api-agent-${key}`}>
          {t(`agents.api.capabilities.${key}`)}
        </FieldLabel>
      </FieldContent>
    </Field>
  );

  return (
    <>
      <form onSubmit={submit} noValidate className='space-y-4'>
        <FieldGroup>
          <Field data-invalid={nameMissing ? true : undefined}>
            <FieldLabel htmlFor='api-agent-name'>
              {t('agents.api.name')}
            </FieldLabel>
            <Input
              id='api-agent-name'
              value={name}
              aria-invalid={nameMissing ? true : undefined}
              onChange={(event) => {
                setNameMissing(false);
                setName(event.target.value);
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='api-agent-description'>
              {t('agents.api.description')}
            </FieldLabel>
            <Input
              id='api-agent-description'
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='api-agent-model'>
              {t('agents.api.model')}
            </FieldLabel>
            <Select
              items={options}
              value={model}
              onValueChange={(next: string | null) => {
                if (next === NEW_SERVICE) {
                  knownServices.current = new Set(
                    (services.data ?? []).map((service) => service.name),
                  );
                  setAddingService(true);
                  return;
                }
                setModel(next ?? DEFAULT_MODEL);
              }}
            >
              <SelectTrigger id='api-agent-model' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
                {canAddService ? (
                  <>
                    <SelectSeparator />
                    <SelectItem
                      value={NEW_SERVICE}
                      data-testid='api-agent-new-service'
                    >
                      <PlusIcon aria-hidden='true' />
                      {t('agents.api.newService')}
                    </SelectItem>
                  </>
                ) : null}
              </SelectContent>
            </Select>
            <FieldDescription>{t('agents.api.modelHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor='api-agent-instructions'>
              {t('agents.api.instructions')}
            </FieldLabel>
            <Textarea
              id='api-agent-instructions'
              rows={4}
              value={instructions}
              placeholder={t('agents.api.instructionsPlaceholder')}
              onChange={(event) => setInstructions(event.target.value)}
            />
          </Field>
          <div className='space-y-2'>
            <div className='text-sm font-medium'>
              {t('agents.api.capabilitiesLabel')}
            </div>
            {flag('webSearch')}
            {flag('attachments')}
            {flag('appData')}
          </div>
          <Field>
            <FieldLabel htmlFor='api-agent-skills'>
              {t('agents.api.skills')}
            </FieldLabel>
            <SkillsSelect
              id='api-agent-skills'
              value={skillIds}
              onChange={setSkillIds}
            />
          </Field>
          {agent?.builtIn ? null : (
            <Field orientation='horizontal'>
              <Switch
                id='api-agent-enabled'
                checked={enabled}
                onCheckedChange={setEnabled}
              />
              <FieldLabel htmlFor='api-agent-enabled'>
                {t('agents.api.enabled')}
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>
        <div className='flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between'>
          {agent?.builtIn ? (
            <Button
              type='button'
              variant='outline'
              disabled={save.isPending}
              onClick={() => save.mutate(true)}
            >
              {t('agents.api.restore')}
            </Button>
          ) : (
            <span />
          )}
          <div className='flex gap-2'>
            <Button type='button' variant='outline' onClick={onDone}>
              {t('actions.cancel')}
            </Button>
            <Button type='submit' disabled={save.isPending}>
              {agent ? t('actions.save') : t('agents.api.create')}
            </Button>
          </div>
        </div>
      </form>
      {canAddService && services.data ? (
        <ServiceDialog
          open={addingService}
          service={null}
          services={services.data}
          canManage
          onOpenChange={(open) => {
            setAddingService(open);
            if (!open)
              void queryClient.invalidateQueries({
                queryKey: agentsKeys.services,
              });
          }}
        />
      ) : null}
    </>
  );
}
