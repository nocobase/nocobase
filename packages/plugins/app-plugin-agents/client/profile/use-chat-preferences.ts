/** The one read of the person's chat preferences (`GET agents/chatPreferences`) and a save that keeps it in step. */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import type {
  ChatPreferences,
  ChatPreferencesPatch,
} from '../../shared/conversations.js';
import { chatKeys } from '../chat/keys.js';
import { useChatApi } from '../chat/use-chat-api.js';
import { useNotify } from '../hooks/use-notify.js';

/** The person's chat preferences. */
export function useChatPreferences(): UseQueryResult<ChatPreferences> {
  const api = useChatApi();
  return useQuery({
    queryKey: chatKeys.preferences,
    queryFn: () => api.preferences(),
    retry: false,
  });
}

/** Saves a change to the person's chat preferences and confirms it with `saved`. */
export function useSaveChatPreferences(
  saved: string,
  onSaved?: () => void,
): UseMutationResult<ChatPreferences, Error, ChatPreferencesPatch> {
  const api = useChatApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: ChatPreferencesPatch) => api.updatePreferences(patch),
    onSuccess: (next) => {
      queryClient.setQueryData(chatKeys.preferences, next);
      onSaved?.();
      notify.success(saved);
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.preferences });
      notify.error(error);
    },
  });
}
