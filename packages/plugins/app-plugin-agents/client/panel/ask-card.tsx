/**
 * What the agent asked its owner (`ConversationNeedsYou` with `confirm`), as one card at the end of the conversation
 * with Approve and Reject. Either sends the answer as the owner's next message, which the agent reads like any other.
 */
import { CircleHelpIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { useChatTranslation } from './chat-i18n.js';

export function AskCard({
  question,
  disabled,
  onAnswer,
}: {
  readonly question: string;
  readonly disabled?: boolean;
  readonly onAnswer: (answer: string) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div
      role='group'
      aria-label={t('chat.askCard.title')}
      data-chat-ask=''
      className='flex gap-3 rounded-lg border border-status-warning/40 bg-status-warning/5 p-3 text-sm'
    >
      <CircleHelpIcon
        className='mt-0.5 size-4 shrink-0 text-status-warning'
        aria-hidden='true'
      />
      <div className='min-w-0 flex-1 space-y-2'>
        <p className='font-medium'>{t('chat.askCard.title')}</p>
        <p className='break-words text-muted-foreground'>{question}</p>
        <div className='flex flex-wrap gap-2'>
          <Button
            size='sm'
            disabled={disabled}
            onClick={() => onAnswer(t('chat.askCard.approved'))}
          >
            {t('chat.askCard.approve')}
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={disabled}
            onClick={() => onAnswer(t('chat.askCard.rejected'))}
          >
            {t('chat.askCard.reject')}
          </Button>
        </div>
      </div>
    </div>
  );
}
