/**
 * The team default Agent, in one compact row above the Agent table: the agent new conversations go to when a person
 * has not chosen a default of their own (`GET/PATCH /api/agents/chatSettings`). Only an enabled agent everyone may
 * chat with can be chosen; "None" leaves it to the first Chat Agent available. Who does not manage agents sees it
 * without a way to change it. Choosing another one here is also how the current default is freed before it is
 * deleted or limited to some roles, which the server refuses while it is the default.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import type { ChatSettings } from '../../../shared/conversations.js';
import { chatKeys } from '../../chat/keys.js';
import { eligibleTeamDefault, useTeamSettings } from './team-default-state.js';
import { useChatApi } from '../../chat/use-chat-api.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Button } from '../../components/ui/button.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { useSetting } from '../../hooks/use-access.js';
import { useNotify } from '../../hooks/use-notify.js';

const NONE = '__none';

export function TeamDefaultBar({
  agents,
}: {
  readonly agents: readonly AgentView[];
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useChatApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const canManage = useSetting('agents.agents', 'manage');
  const settings = useTeamSettings();
  // Unknown until read: an unreadable setting is never shown as "None", which saving would then write.
  const current = settings.data?.defaultAgentId;
  const save = useMutation({
    mutationFn: (defaultAgentId: string | null) =>
      api.updateSettings({ defaultAgentId }),
    onSuccess: (next: ChatSettings) => {
      queryClient.setQueryData(chatKeys.settings, next);
      // The chat's agent lists mark the system default, which `/me/agent` names.
      void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
      notify.success(t('agents.teamDefault.saved'));
    },
    onError: (error) => notify.error(error),
  });
  const chosen = save.isPending ? (save.variables ?? null) : current;
  const eligible = agents.filter(eligibleTeamDefault);
  // A default that no longer fits (set before it was limited, or from the command line) still shows as chosen.
  const stale =
    chosen && !eligible.some((agent) => agent.id === chosen)
      ? (agents.find((agent) => agent.id === chosen) ?? null)
      : null;
  const items = [
    { value: NONE, label: t('agents.teamDefault.none') },
    ...[...eligible, ...(stale ? [stale] : [])].map((agent) => ({
      value: agent.id,
      label: agent.name,
    })),
  ];
  return (
    <div
      className='flex flex-col gap-2 rounded-lg border bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:gap-3'
      data-testid='agents-team-default'
    >
      <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5'>
        <label
          htmlFor='agents-team-default-select'
          className='shrink-0 text-sm font-medium'
        >
          {t('agents.teamDefault.label')}
        </label>
        <span className='min-w-0 text-xs text-muted-foreground'>
          {t('agents.teamDefault.hint')}
        </span>
      </div>
      {settings.isError && !settings.data ? (
        <div
          className='flex items-center gap-2 text-sm text-destructive'
          role='alert'
          data-testid='agents-team-default-error'
        >
          <span>{t('agents.teamDefault.loadFailed')}</span>
          <Button
            variant='outline'
            size='sm'
            onClick={() => void settings.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : current === undefined ? (
        <Skeleton className='h-8 w-full sm:w-64' />
      ) : (
        <Select
          items={items}
          value={chosen ?? NONE}
          disabled={!canManage || save.isPending}
          onValueChange={(next: string | null) => {
            const id = !next || next === NONE ? null : next;
            if (id !== current) save.mutate(id);
          }}
        >
          <SelectTrigger
            id='agents-team-default-select'
            className='w-full sm:w-fit sm:max-w-sm sm:min-w-64'
            data-testid='agents-team-default-select'
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
                {stale && item.value === stale.id ? (
                  <AgTag tone='amber'>{t('agents.teamDefault.stale')}</AgTag>
                ) : null}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
