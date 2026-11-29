/**
 * What a new conversation offers before the first message: a few questions to start from, which fill the composer.
 * The person's earlier conversations are one click away in the history.
 */
import type { ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { useChatTranslation } from './chat-i18n.js';

const SUGGESTIONS = ['summarize', 'draft', 'find'] as const;

export function EmptyStarters({
  insertText,
}: {
  readonly insertText: (text: string) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div className='mt-4 flex w-full max-w-sm flex-col gap-4 text-left'>
      <div className='flex flex-col gap-1.5' data-testid='chat-suggestions'>
        {SUGGESTIONS.map((key) => (
          <Button
            key={key}
            variant='outline'
            size='sm'
            className='h-auto justify-start py-1.5 text-left whitespace-normal'
            onClick={() => insertText(t(`chat.starters.${key}`))}
          >
            {t(`chat.starters.${key}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
