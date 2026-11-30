/**
 * The preview beside an online agent's settings: a message answered with the unsaved instructions and model, one at a
 * time, without tools, skills or the application's data. Nothing is stored.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation } from '@tanstack/react-query';
import { ArrowUpIcon, RefreshCwIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { OnlineAgentPreview as Answer } from '../../../shared/online-agents.js';
import { AgentAvatar } from '../../components/agent-avatar.js';
import { Button } from '../../components/ui/button.js';
import { Spinner } from '../../components/ui/spinner.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { errorText } from '../../hooks/use-notify.js';
import type { OnlineDraft } from './drafts.js';

interface Turn {
  readonly id: number;
  readonly prompt: string;
  readonly answer: Answer | null;
  readonly error: string | null;
}

export function AgentPreview({
  draft,
}: {
  readonly draft: OnlineDraft;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const [prompt, setPrompt] = useState('');
  const [turns, setTurns] = useState<readonly Turn[]>([]);
  const ask = useMutation({
    mutationFn: (text: string) =>
      api.previewAgent({
        instructions: draft.instructions.trim() || null,
        modelService: draft.modelService,
        model: draft.model,
        prompt: text,
      }),
    onSuccess: (answer, text) =>
      setTurns((all) => [
        ...all,
        { id: all.length, prompt: text, answer, error: null },
      ]),
    onError: (error, text) =>
      setTurns((all) => [
        ...all,
        {
          id: all.length,
          prompt: text,
          answer: null,
          error: errorText(
            t,
            error,
            error instanceof Error ? error.message : String(error),
          ),
        },
      ]),
  });
  const send = () => {
    const text = prompt.trim();
    if (!text || ask.isPending) return;
    setPrompt('');
    ask.mutate(text);
  };
  return (
    <aside
      className='flex h-[34rem] flex-col rounded-lg border bg-card lg:sticky lg:top-4'
      aria-label={t('agentPage.preview.title')}
      data-testid='agent-preview'
    >
      <div className='flex items-center gap-2 border-b px-4 py-3'>
        <span className='text-sm font-medium'>
          {t('agentPage.preview.title')}
        </span>
        <span className='text-xs text-muted-foreground'>
          {t('agentPage.preview.hint')}
        </span>
        <Button
          variant='ghost'
          size='icon-sm'
          className='ml-auto'
          aria-label={t('agentPage.preview.restart')}
          disabled={turns.length === 0 || ask.isPending}
          onClick={() => setTurns([])}
        >
          <RefreshCwIcon />
        </Button>
      </div>
      <div className='min-h-0 flex-1 space-y-4 overflow-y-auto p-4'>
        {turns.length === 0 && !ask.isPending ? (
          <div className='space-y-2 text-sm text-muted-foreground'>
            <p>{t('agentPage.preview.empty')}</p>
            <p className='text-xs'>{t('agentPage.preview.noTools')}</p>
          </div>
        ) : null}
        {turns.map((turn) => (
          <div key={turn.id} className='space-y-3'>
            <Prompt text={turn.prompt} />
            <div className='flex gap-2'>
              <AgentAvatar name={draft.name} className='size-6 rounded-full' />
              <div className='min-w-0 flex-1 space-y-1 text-sm'>
                {turn.answer ? (
                  <>
                    <p className='whitespace-pre-wrap'>{turn.answer.text}</p>
                    <p className='text-xs text-muted-foreground'>
                      {turn.answer.totalTokens === null
                        ? t('agentPage.preview.metaNoTokens', {
                            model: turn.answer.model,
                            seconds: (turn.answer.durationMs / 1000).toFixed(1),
                          })
                        : t('agentPage.preview.meta', {
                            model: turn.answer.model,
                            seconds: (turn.answer.durationMs / 1000).toFixed(1),
                            tokens: tokensText(turn.answer.totalTokens),
                          })}
                    </p>
                  </>
                ) : (
                  <p className='text-destructive'>
                    {`${t('agentPage.preview.failed')}: ${turn.error ?? ''}`}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
        {ask.isPending && ask.variables ? (
          <div className='space-y-3'>
            <Prompt text={ask.variables} />
            <Spinner />
          </div>
        ) : null}
      </div>
      <div className='p-3'>
        <div className='relative rounded-lg border'>
          <Textarea
            value={prompt}
            rows={3}
            placeholder={t('agentPage.preview.placeholder')}
            aria-label={t('agentPage.preview.placeholder')}
            className='resize-none border-0 pr-12 shadow-none focus-visible:ring-0'
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            data-testid='agent-preview-input'
          />
          <Button
            size='icon-sm'
            className='absolute right-2 bottom-2 rounded-full'
            aria-label={t('agentPage.preview.send')}
            disabled={!prompt.trim() || ask.isPending}
            onClick={send}
          >
            <ArrowUpIcon />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function Prompt({ text }: { readonly text: string }): ReactElement {
  return (
    <div className='flex justify-end'>
      <p className='max-w-[85%] rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-wrap'>
        {text}
      </p>
    </div>
  );
}

function tokensText(tokens: number): string {
  return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : String(tokens);
}
