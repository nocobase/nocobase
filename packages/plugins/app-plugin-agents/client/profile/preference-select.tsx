/** One preference row whose control is a select over a chat preference, saved as soon as it changes. */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import type {
  ChatPreferences,
  ChatPreferencesPatch,
} from '../../shared/conversations.js';
import { AgLoadError } from '../components/ag-states.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from '../components/ui/field.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import {
  LoadingSkeleton,
  PreferenceControl,
  RefreshFailed,
} from './preferences.js';
import {
  useChatPreferences,
  useSaveChatPreferences,
} from './use-chat-preferences.js';

export function PreferenceSelect({
  id,
  testId,
  label,
  description,
  saved,
  items,
  read,
  patch,
}: {
  readonly id: string;
  /** The row's; the trigger's is `${testId}-select`. */
  readonly testId: string;
  readonly label: string;
  readonly description: string;
  /** The toast once a change is saved. */
  readonly saved: string;
  readonly items: readonly { readonly value: string; readonly label: string }[];
  /** The chosen item's value in the saved preferences. */
  readonly read: (preferences: ChatPreferences) => string;
  /** The change that saves `value`. */
  readonly patch: (value: string) => ChatPreferencesPatch;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const preferences = useChatPreferences();
  const save = useSaveChatPreferences(saved);
  const retry = (): void => void preferences.refetch();
  const data = preferences.data;
  return (
    <Field orientation='responsive' data-testid={testId}>
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
      <PreferenceControl>
        {data ? (
          <>
            <Select
              items={items}
              value={read(data)}
              disabled={save.isPending}
              onValueChange={(next: string | null) => {
                if (next && next !== read(data)) save.mutate(patch(next));
              }}
            >
              <SelectTrigger
                id={id}
                className='w-full'
                data-testid={`${testId}-select`}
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
            {preferences.isError ? <RefreshFailed onRetry={retry} /> : null}
          </>
        ) : preferences.isError ? (
          <AgLoadError
            title={t('chatProfile.loadFailed')}
            error={preferences.error}
            onRetry={retry}
          />
        ) : (
          <LoadingSkeleton className='h-9 w-full' />
        )}
      </PreferenceControl>
    </Field>
  );
}
