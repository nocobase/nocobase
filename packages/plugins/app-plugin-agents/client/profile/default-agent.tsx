/**
 * "My default chat agent", for the person's preferences: which agent their new conversations go to (any Chat Agent or
 * Coding Agent they may chat with, or the system default), chosen with the agent picker. It renders as one preference
 * row — label and description, then the control — which sits beside the label in a wide `FieldGroup` and below it in a
 * narrow one. The application places the field (for example, its Preferences page).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import type { ChatAgent, ChatPreferences } from '../../shared/conversations.js';
import { AvailabilityDot } from '../components/availability-dot.js';
import { chatKeys } from '../chat/keys.js';
import { useChatAgents } from '../chat/use-chat.js';
import { AgLoadError } from '../components/ag-states.js';
import { AgTag } from '../components/ag-tag.js';
import { AgentPicker } from '../components/agent-picker.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from '../components/ui/field.js';
import { useAgentPickerLabels } from '../hooks/use-agent-picker-labels.js';
import { useAgentText } from '../hooks/use-vocabulary.js';
import {
  LoadingSkeleton,
  PreferenceControl,
  RefreshFailed,
} from './preferences.js';
import {
  useChatPreferences,
  useSaveChatPreferences,
} from './use-chat-preferences.js';

const ID = 'ag-profile-default-agent';

export function DefaultAgentPreference(): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const preferences = useChatPreferences();
  const agents = useChatAgents();
  const retry = (): void => {
    void preferences.refetch();
    void agents.refetch();
  };
  let control: ReactNode;
  if (!preferences.data || !agents.data)
    control =
      preferences.isError || agents.isError ? (
        <AgLoadError
          title={t('chatProfile.loadFailed')}
          error={preferences.error ?? agents.error}
          onRetry={retry}
        />
      ) : (
        <LoadingSkeleton className='h-9 w-full' />
      );
  else if (agents.data.length === 0) control = null;
  else
    control = (
      <DefaultAgentControl
        preferences={preferences.data}
        agents={agents.data}
        refreshFailed={
          preferences.isError || agents.isError ? (
            <RefreshFailed onRetry={retry} />
          ) : null
        }
      />
    );
  const empty = agents.data?.length === 0;
  return (
    <Field orientation='responsive' data-testid='profile-agent'>
      <FieldContent>
        <FieldLabel htmlFor={empty ? undefined : ID}>
          {t('chatProfile.defaultAgent')}
        </FieldLabel>
        <FieldDescription
          data-testid={empty ? 'profile-agent-empty' : undefined}
        >
          {empty ? t('me.defaultAgent.none') : t('me.defaultAgent.description')}
        </FieldDescription>
      </FieldContent>
      {control === null ? null : (
        <PreferenceControl>{control}</PreferenceControl>
      )}
    </Field>
  );
}

function DefaultAgentControl({
  preferences,
  agents,
  refreshFailed,
}: {
  readonly preferences: ChatPreferences;
  readonly agents: readonly ChatAgent[];
  readonly refreshFailed: ReactNode;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const text = useAgentText();
  const queryClient = useQueryClient();
  const save = useSaveChatPreferences(t('chatProfile.saved'), () => {
    void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
  });
  const labels = useAgentPickerLabels(t('chatProfile.defaultAgent'));
  const system = agents.find((agent) => agent.isSystemDefault) ?? null;
  const systemLabel = system
    ? t('chatProfile.systemDefaultNamed', { name: text.name(system) })
    : t('chatProfile.systemDefault');
  // The list marks the person's own (one saved as `online` reads as the first Chat Agent); an agent it no longer holds
  // reads as the system default, which is what the person gets.
  const current = preferences.defaultAgentId
    ? (agents.find((agent) => agent.isMyDefault)?.id ?? null)
    : null;
  const chosen = agents.find((agent) => agent.id === current) ?? system;

  return (
    <>
      <AgentPicker
        id={ID}
        agents={agents}
        value={current}
        // The system default: no agent of the person's own.
        {...(current === null
          ? {
              shown: {
                name: null,
                availability: system?.availability ?? null,
              },
            }
          : {})}
        agentName={(agent) => text.name(agent)}
        labels={{ ...labels, none: systemLabel }}
        noneOption={{
          label: systemLabel,
          onSelect: () => {
            if (preferences.defaultAgentId !== null)
              save.mutate({ defaultAgentId: null });
          },
        }}
        onSelect={(agentId) => {
          if (agentId !== preferences.defaultAgentId)
            save.mutate({ defaultAgentId: agentId });
        }}
        disabled={save.isPending}
        className='w-full'
        data-testid='profile-default-agent'
      />
      <p className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
        {chosen ? (
          <>
            <AvailabilityDot availability={chosen.availability} />
            {chosen.availability.online
              ? t('chat.availability.online')
              : t(
                  `chat.availability.${chosen.availability.reason ?? 'noRunner'}`,
                )}
            {chosen.personalOnly ? (
              <AgTag tone='violet'>{t('chat.agents.personalOnly')}</AgTag>
            ) : null}
          </>
        ) : (
          t('chatProfile.noDefault')
        )}
      </p>
      {refreshFailed}
    </>
  );
}
