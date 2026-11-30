/**
 * The default agent for new conversations, in the Agent page's toolbar: where a new conversation goes when its person
 * chose no default of their own. Only an enabled agent every member may chat with can be it; without one chosen, the
 * built-in assistant is. Readers see it; managers of agents change it.
 */
import { useTranslation } from '@nocobase/i18n/client';
import {
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type { ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import type { ChatSettings } from '../../../shared/conversations.js';
import { chatKeys } from '../../chat/keys.js';
import { useChatApi } from '../../chat/use-chat.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { isBuiltin } from './model.js';

const NONE = '__none__';

export function TeamDefaultSelect({
  agents,
  settings,
  canManage,
}: {
  readonly agents: readonly AgentView[];
  readonly settings: UseQueryResult<ChatSettings>;
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const api = useChatApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (defaultAgentId: string | null) =>
      api.updateSettings({ defaultAgentId }),
    onSuccess: (next) => {
      queryClient.setQueryData(chatKeys.settings, next);
      void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
      notify.success(t('agentPage.teamDefault.saved'));
    },
    onError: (error) => notify.error(error),
  });
  if (!settings.data) return <Skeleton className='h-8 w-44' />;
  // Everyone's default: enabled, and open to every member.
  const eligible = agents.filter(
    (agent) => agent.status === 'enabled' && !agent.chatRoles?.length,
  );
  const builtin = eligible.find(isBuiltin);
  const current = settings.data.defaultAgentId ?? builtin?.id ?? NONE;
  const items = [
    ...(builtin
      ? []
      : [{ value: NONE, label: t('agentPage.teamDefault.none') }]),
    ...eligible.map((agent) => ({
      value: agent.id,
      label: text(agent.nameText, agent.name),
    })),
  ];
  return (
    <Select
      items={items}
      value={current}
      disabled={!canManage || save.isPending}
      onValueChange={(next: string | null) => {
        const id = !next || next === NONE ? null : next;
        if (id !== current) save.mutate(id);
      }}
    >
      <SelectTrigger
        className='w-full sm:w-44'
        aria-label={t('agentPage.teamDefault.label')}
        data-testid='agents-team-default'
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
