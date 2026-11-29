/**
 * The agents answering through a model service, on the Agent page: the built-in assistant and those people added, each
 * with its own name, instructions, model, capabilities and skills. Added and changed in a dialog; the built-in one can
 * be renamed, given another model and restored to its defaults, never deleted.
 */
import { PHONE_CARD_TABLE } from '../../lib/table-cards.js';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BotIcon, MoreHorizontalIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';

import { agentsKeys } from '../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import { SkillsSelect } from '../../components/skills-select.js';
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
import { AgTag } from '../../components/ag-tag.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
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
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { Textarea } from '../../components/ui/textarea.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import {
  apiAgentsKey,
  useApiAgentName,
  type ApiAgent,
} from './api-agent-name.js';
import { useNotify } from '../../hooks/use-notify.js';

export function ApiAgentsSection({
  creating,
  onCreatingChange,
  search = '',
  onlyDisabled = false,
}: {
  readonly creating: boolean;
  readonly onCreatingChange: (open: boolean) => void;
  /** Narrows the list to agents whose name or description has this text. */
  readonly search?: string;
  /** The page's "Disabled" tab: only disabled agents. */
  readonly onlyDisabled?: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const nameOf = useApiAgentName();
  const agents = useQuery({
    queryKey: apiAgentsKey,
    queryFn: () => api.onlineAgents(),
  });
  const [editing, setEditing] = useState<ApiAgent | null>(null);
  const [deleting, setDeleting] = useState<ApiAgent | null>(null);
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: apiAgentsKey });
  const remove = useMutation({
    mutationFn: (agent: ApiAgent) => api.deleteOnlineAgent(agent.id),
    onSuccess: (_, agent) =>
      notify.success(t('agents.api.deleted', { name: nameOf(agent) })),
    onError: (error) => notify.error(error),
    onSettled: refresh,
  });

  return (
    <section className='min-w-0 space-y-3' aria-labelledby='agents-api-heading'>
      <div>
        <h2
          id='agents-api-heading'
          className='font-heading text-base font-semibold'
        >
          {t('agents.api.heading')}
        </h2>
        <p className='text-sm text-muted-foreground'>{t('agents.api.hint')}</p>
      </div>
      {agents.isError && !agents.data ? (
        <AgLoadError
          title={t('agents.loadFailed')}
          error={agents.error}
          onRetry={() => void agents.refetch()}
        />
      ) : !agents.data ? (
        <AgListSkeleton rows={1} />
      ) : (
        <div className='rounded-lg border'>
          <Table
            aria-label={t('agents.api.heading')}
            className={PHONE_CARD_TABLE}
          >
            <TableHeader>
              <TableRow>
                <TableHead>{t('agents.api.columns.agent')}</TableHead>
                <TableHead>{t('agents.api.columns.model')}</TableHead>
                <TableHead className='hidden sm:table-cell'>
                  {t('agents.api.columns.who')}
                </TableHead>
                <TableHead>{t('agents.api.columns.status')}</TableHead>
                <TableHead className='w-10' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.data
                .filter(
                  (agent) =>
                    (!onlyDisabled || agent.status === 'disabled') &&
                    (!search.trim() ||
                      `${nameOf(agent)} ${agent.description ?? ''}`
                        .toLowerCase()
                        .includes(search.trim().toLowerCase())),
                )
                .map((agent) => (
                  <TableRow
                    key={agent.id}
                    className='cursor-pointer'
                    data-testid={`api-agent-${agent.id}`}
                    onClick={() => agent.canEdit && setEditing(agent)}
                  >
                    <TableCell>
                      <div className='flex min-w-0 items-center gap-2'>
                        <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-muted'>
                          <BotIcon className='size-4' aria-hidden='true' />
                        </span>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5 font-medium'>
                            <span className='truncate'>{nameOf(agent)}</span>
                            {agent.builtIn ? (
                              <Badge variant='secondary'>
                                {t('agents.api.builtIn')}
                              </Badge>
                            ) : null}
                          </div>
                          <div className='line-clamp-1 text-xs text-muted-foreground'>
                            {agent.description || t('agents.api.noDescription')}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className='text-sm'>
                      {agent.model ? (
                        <span className='font-mono text-xs'>
                          {agent.modelService} / {agent.model}
                        </span>
                      ) : (
                        <span className='text-muted-foreground'>
                          {t('agents.api.defaultModel')}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className='hidden text-sm sm:table-cell'>
                      {agent.chatRoles?.length
                        ? t('agents.api.someRoles', {
                            count: agent.chatRoles.length,
                          })
                        : t('agents.api.everyone')}
                    </TableCell>
                    <TableCell>
                      <AgTag
                        tone={
                          agent.status === 'enabled' ? 'success' : 'neutral'
                        }
                      >
                        {t(`agents.api.status.${agent.status}`)}
                      </AgTag>
                    </TableCell>
                    <TableCell onClick={(event) => event.stopPropagation()}>
                      {agent.canEdit ? (
                        <DropdownMenu>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      variant='ghost'
                                      size='icon-sm'
                                      aria-label={t('agents.api.actionsFor', {
                                        name: nameOf(agent),
                                      })}
                                    />
                                  }
                                />
                              }
                            >
                              <MoreHorizontalIcon />
                            </TooltipTrigger>
                            <TooltipContent>
                              {t('agents.api.actionsFor', {
                                name: nameOf(agent),
                              })}
                            </TooltipContent>
                          </Tooltip>
                          <DropdownMenuContent
                            align='end'
                            className='w-auto min-w-40'
                          >
                            <DropdownMenuItem onClick={() => setEditing(agent)}>
                              {t('agents.api.edit')}
                            </DropdownMenuItem>
                            {agent.builtIn ? null : (
                              <DropdownMenuItem
                                variant='destructive'
                                onClick={() => setDeleting(agent)}
                              >
                                {t('agents.api.delete')}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      )}
      <ApiAgentDialog
        open={creating || editing !== null}
        agent={editing}
        onClose={() => {
          setEditing(null);
          onCreatingChange(false);
        }}
      />
      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('agents.api.deleteTitle', {
                name: deleting ? nameOf(deleting) : '',
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('agents.api.deleteHint')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                if (deleting) remove.mutate(deleting);
                setDeleting(null);
              }}
            >
              {t('agents.api.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

const DEFAULT_MODEL = '__default__';

/** Adds an agent answering through a model service (no `agent`), or changes one. */
function ApiAgentDialog({
  open,
  agent,
  onClose,
}: {
  readonly open: boolean;
  readonly agent: ApiAgent | null;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {agent ? t('agents.api.editTitle') : t('agents.api.newTitle')}
          </DialogTitle>
          <DialogDescription>{t('agents.api.formHint')}</DialogDescription>
        </DialogHeader>
        {open ? (
          <ApiAgentForm
            key={agent?.id ?? 'new'}
            agent={agent}
            onDone={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ApiAgentForm({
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
    <form onSubmit={submit} noValidate className='space-y-4'>
      <FieldGroup className='max-h-[60vh] overflow-y-auto pr-1'>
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
            onValueChange={(next: string | null) =>
              setModel(next ?? DEFAULT_MODEL)
            }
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
      <DialogFooter className='gap-2 sm:justify-between'>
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
      </DialogFooter>
    </form>
  );
}
