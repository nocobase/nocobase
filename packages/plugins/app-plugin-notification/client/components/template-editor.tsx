import { useEffect, useRef, useState, type ReactElement } from 'react';

import type {
  NotificationTemplateEdition,
  NotificationTemplatePreview,
  NotificationTemplateText,
} from '../../shared/templates.js';
import { useSettingsApi } from '../settings/hooks.js';
import { failureMessage, useNotificationText } from '../text.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Spinner } from './ui/spinner.js';
import { Textarea } from './ui/textarea.js';
import { unknownVariables, type TemplateDraft } from './template-draft.js';

/**
 * The editor of one kind's application defaults in one language: the title and the body, variables inserted where the
 * cursor is, and a live preview of the draft with the kind's sample data. A draft that does not render shows its error
 * in the preview only. The host owns the draft, saving and leaving.
 */
export function TemplateEditor({
  id,
  locale,
  channelType,
  savedPreview,
  edition,
  variables,
  draft,
  onChange,
  disabled = false,
}: {
  readonly id: string;
  readonly locale: string;
  readonly channelType?: string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly edition: NotificationTemplateEdition;
  readonly variables: readonly {
    readonly name: string;
    readonly description: NotificationTemplateText;
  }[];
  readonly draft: TemplateDraft;
  readonly onChange: (draft: TemplateDraft) => void;
  readonly disabled?: boolean;
}): ReactElement {
  const { t, text } = useNotificationText();
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState<'title' | 'body'>('body');
  const unknown = unknownVariables(`${draft.title}\n${draft.body}`, variables);
  const insert = (name: string) => {
    const field = focused === 'title' ? titleRef.current : bodyRef.current;
    const value = draft[focused];
    const placeholder = `{{${name}}}`;
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? start;
    onChange({
      ...draft,
      [focused]: value.slice(0, start) + placeholder + value.slice(end),
    });
    const caret = start + placeholder.length;
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(caret, caret);
    });
  };
  return (
    <div className='space-y-3'>
      <div className='space-y-1.5'>
        <label htmlFor={`${id}-title`} className='block text-sm font-medium'>
          {t('templates.messageTitle')}
        </label>
        <Input
          id={`${id}-title`}
          ref={titleRef}
          value={draft.title}
          maxLength={2000}
          disabled={disabled}
          placeholder={edition.defaults.title}
          onFocus={() => setFocused('title')}
          onChange={(event) =>
            onChange({ ...draft, title: event.target.value })
          }
        />
      </div>
      <div className='space-y-1.5'>
        <label htmlFor={`${id}-body`} className='block text-sm font-medium'>
          {t('templates.messageBody')}
        </label>
        <Textarea
          id={`${id}-body`}
          ref={bodyRef}
          value={draft.body}
          maxLength={16000}
          rows={4}
          disabled={disabled}
          placeholder={edition.defaults.body}
          onFocus={() => setFocused('body')}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
        />
      </div>
      {variables.length ? (
        <div
          role='group'
          aria-label={t('templates.insertVariable')}
          className='flex flex-wrap items-center gap-1.5'
        >
          <span className='text-xs text-muted-foreground'>
            {t('templates.insertVariable')}
          </span>
          {variables.map((variable) => (
            <Button
              key={variable.name}
              variant='outline'
              size='xs'
              disabled={disabled}
              title={text(variable.description)}
              className='border-dashed font-mono'
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insert(variable.name)}
            >
              {`{{${variable.name}}}`}
            </Button>
          ))}
        </div>
      ) : null}
      <DraftPreview
        id={id}
        locale={locale}
        channelType={channelType}
        savedPreview={savedPreview}
        draft={draft}
        unknown={unknown}
      />
      <p className='text-xs text-muted-foreground'>
        {t('templates.inheritHint')}
      </p>
    </div>
  );
}

/** The draft rendered with the kind's sample data, a moment after the last keystroke. */
function DraftPreview({
  id,
  locale,
  channelType,
  savedPreview,
  draft,
  unknown,
}: {
  readonly id: string;
  readonly locale: string;
  readonly channelType?: string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly draft: TemplateDraft;
  readonly unknown: readonly string[];
}): ReactElement {
  const api = useSettingsApi();
  const { t } = useNotificationText();
  const [result, setResult] = useState<{
    readonly key: string;
    readonly preview?: NotificationTemplatePreview;
    readonly error?: string;
  }>();
  const key = JSON.stringify([
    id,
    locale,
    channelType,
    draft.title,
    draft.body,
  ]);
  useEffect(() => {
    if (savedPreview || unknown.length) return;
    let current = true;
    const timer = setTimeout(() => {
      api.previewKind(id, locale, draft, channelType).then(
        (preview) => {
          if (current) setResult({ key, preview });
        },
        (cause: unknown) => {
          if (current)
            setResult({
              key,
              error: failureMessage(cause, t('templates.invalidTemplate')),
            });
        },
      );
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // `key` names the draft; `unknown` follows from it.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key, savedPreview]);
  const pending = !savedPreview && !unknown.length && result?.key !== key;
  const content = savedPreview?.content ?? result?.preview?.content;
  return (
    <section aria-label={t('templates.preview')} className='space-y-1.5'>
      <p className='flex items-center gap-2 text-sm font-medium'>
        {t('templates.preview')}
        <span className='text-xs font-normal text-muted-foreground'>
          {t('templates.synthetic')}
        </span>
        {pending ? <Spinner aria-hidden className='size-3.5' /> : null}
      </p>
      {unknown.length ? (
        <p
          role='alert'
          className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
        >
          {t('templates.unknownVariables', { variables: unknown.join(', ') })}
        </p>
      ) : !savedPreview && result?.error ? (
        <p
          role='alert'
          className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
        >
          {result.error}
        </p>
      ) : content ? (
        <div
          className={`space-y-1 rounded-lg bg-muted p-3 text-sm ${pending ? 'opacity-60' : ''}`}
        >
          <p className='font-semibold break-words'>{content.title}</p>
          <p className='break-words whitespace-pre-wrap'>{content.body}</p>
        </div>
      ) : (
        <div className='h-16 rounded-lg bg-muted' />
      )}
    </section>
  );
}
