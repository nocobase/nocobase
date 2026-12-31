import { useEffect, useRef, useState, type ReactElement } from 'react';

import {
  hasPlaceholder,
  type NotificationTemplateEdition,
  type NotificationTemplatePreview,
  type NotificationTemplateView,
} from '@nocobase/notification/shared';
import { useSettingsApi } from '../settings/hooks.js';
import { failureMessage, useNotificationText } from '../text.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Spinner } from './ui/spinner.js';
import { Textarea } from './ui/textarea.js';
import {
  invalidPlaceholders,
  isBlank,
  isBrace,
  type TemplateDraft,
} from './template-draft.js';
import { VariableMenu } from './variable-menu.js';

/**
 * The editor of one kind's application defaults in one language: the title and the body, variables inserted where the
 * cursor is, and a live preview of the draft with the kind's sample data. A draft that does not render shows its error
 * in the preview only. The host owns the draft, saving and leaving.
 */
export function TemplateEditor({
  id,
  locale,
  channelType,
  previewChannelType,
  previewChannels,
  onPreviewChannelChange,
  displayChannel,
  savedPreview,
  edition,
  variables,
  inheritsShared = false,
  draft,
  onChange,
  disabled = false,
}: {
  readonly id: string;
  readonly locale: string;
  readonly channelType?: string;
  readonly previewChannelType?: string;
  readonly previewChannels?: readonly string[];
  readonly onPreviewChannelChange?: (channel: string) => void;
  readonly displayChannel?: (channel: string) => string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly edition: NotificationTemplateEdition;
  readonly variables: NotificationTemplateView['variables'];
  /** Whether an empty part uses the text every channel shares, rather than the built-in one. */
  readonly inheritsShared?: boolean;
  readonly draft: TemplateDraft;
  readonly onChange: (draft: TemplateDraft) => void;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useNotificationText();
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const invalid = invalidPlaceholders(draft, variables);
  const fieldOf = (part: keyof TemplateDraft) =>
    part === 'title' ? titleRef.current : bodyRef.current;
  /** Puts `value` in the draft and the cursor at `caret` once the field shows it. */
  const write = (part: keyof TemplateDraft, value: string, caret: number) => {
    // Before the pressed button goes away: a dialog that loses its focused element takes the focus.
    fieldOf(part)?.focus();
    onChange({ ...draft, [part]: value });
    requestAnimationFrame(() => {
      const field = fieldOf(part);
      field?.focus();
      field?.setSelectionRange(caret, caret);
    });
  };
  const insert = (part: keyof TemplateDraft, name: string) => {
    const field = fieldOf(part);
    const value = draft[part];
    const placeholder = `{{${name}}}`;
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? start;
    write(
      part,
      value.slice(0, start) + placeholder + value.slice(end),
      start + placeholder.length,
    );
    return field;
  };
  const fillLabel = t(
    inheritsShared ? 'templates.fillShared' : 'templates.fillDefault',
  );
  const fieldHeader = (part: keyof TemplateDraft, label: string) => {
    const inherited = edition.defaults[part];
    return (
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <label htmlFor={`${id}-${part}`} className='text-sm font-medium'>
          {label}
        </label>
        <span className='ml-auto flex flex-wrap items-center justify-end gap-1'>
          {!draft[part] && inherited ? (
            <Button
              type='button'
              size='xs'
              variant='ghost'
              aria-label={`${fillLabel} (${label})`}
              disabled={disabled}
              onClick={() => write(part, inherited, inherited.length)}
            >
              {fillLabel}
            </Button>
          ) : null}
          {variables.length ? (
            <VariableMenu
              label={label}
              variables={variables}
              disabled={disabled}
              onInsert={(name) => insert(part, name)}
            />
          ) : null}
        </span>
      </div>
    );
  };
  const blankProps = (part: keyof TemplateDraft) =>
    isBlank(draft[part])
      ? { 'aria-invalid': true, 'aria-describedby': `${id}-${part}-error` }
      : {};
  const blankError = (part: keyof TemplateDraft) =>
    isBlank(draft[part]) ? (
      <p
        id={`${id}-${part}-error`}
        role='alert'
        className='text-sm text-destructive'
      >
        {t('templates.blankText')}
      </p>
    ) : null;
  return (
    <div className='space-y-3'>
      <div className='space-y-1.5'>
        {fieldHeader('title', t('templates.messageTitle'))}
        <Input
          id={`${id}-title`}
          ref={titleRef}
          value={draft.title}
          maxLength={2000}
          disabled={disabled}
          placeholder={edition.defaults.title}
          {...blankProps('title')}
          onChange={(event) =>
            onChange({ ...draft, title: event.target.value })
          }
        />
        {blankError('title')}
      </div>
      <div className='space-y-1.5'>
        {fieldHeader('body', t('templates.messageBody'))}
        <Textarea
          id={`${id}-body`}
          ref={bodyRef}
          value={draft.body}
          maxLength={16000}
          rows={4}
          disabled={disabled}
          placeholder={edition.defaults.body}
          {...blankProps('body')}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
        />
        {blankError('body')}
      </div>
      <DraftPreview
        id={id}
        locale={locale}
        channelType={channelType}
        previewChannelType={previewChannelType}
        previewChannels={previewChannels}
        onPreviewChannelChange={onPreviewChannelChange}
        displayChannel={displayChannel}
        savedPreview={savedPreview}
        // A blank part cannot be saved; until it is fixed, the preview shows what it would inherit.
        title={isBlank(draft.title) ? '' : draft.title}
        body={isBlank(draft.body) ? '' : draft.body}
        appendsLink={
          !channelType &&
          variables.some(
            ({ name, appendedTo }) =>
              appendedTo?.includes(previewChannelType ?? '') &&
              !hasPlaceholder(
                draft.body.trim() ? draft.body : edition.defaults.body,
                name,
              ),
          )
        }
        invalid={invalid}
      />
    </div>
  );
}

/** The draft rendered with the kind's sample data, a moment after the last keystroke. */
function DraftPreview({
  id,
  locale,
  channelType,
  previewChannelType,
  previewChannels,
  onPreviewChannelChange,
  displayChannel,
  savedPreview,
  title,
  body,
  appendsLink,
  invalid,
}: {
  readonly id: string;
  readonly locale: string;
  readonly channelType?: string;
  readonly previewChannelType?: string;
  readonly previewChannels?: readonly string[];
  readonly onPreviewChannelChange?: (channel: string) => void;
  readonly displayChannel?: (channel: string) => string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly title: string;
  readonly body: string;
  readonly appendsLink: boolean;
  readonly invalid: readonly string[];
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
    previewChannelType,
    title,
    body,
  ]);
  useEffect(() => {
    if (savedPreview || invalid.length) return;
    let current = true;
    const timer = setTimeout(() => {
      api
        .previewKind(
          id,
          locale,
          { title, body },
          channelType,
          previewChannelType,
        )
        .then(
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
    // `key` names the draft; `invalid` follows from it.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key, savedPreview]);
  const braces = invalid.filter(isBrace);
  const unknown = invalid.filter((token) => !isBrace(token));
  const pending = !savedPreview && !invalid.length && result?.key !== key;
  const content = savedPreview?.content ?? result?.preview?.content;
  const activePreviewChannel = previewChannelType ?? channelType;
  return (
    <section aria-label={t('templates.preview')} className='space-y-1.5'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='flex items-center gap-2 text-sm font-medium'>
          {t('templates.preview')}
          <span className='text-xs font-normal text-muted-foreground'>
            {t('templates.synthetic')}
          </span>
          {pending ? <Spinner aria-hidden className='size-3.5' /> : null}
        </p>
        {previewChannels &&
        previewChannels.length > 1 &&
        onPreviewChannelChange ? (
          <div
            role='group'
            aria-label={t('templates.channel')}
            className='inline-flex flex-wrap items-center gap-0.5 rounded-md border bg-muted p-0.5'
          >
            {previewChannels.map((ch) => {
              const active = ch === activePreviewChannel;
              return (
                <button
                  key={ch}
                  type='button'
                  aria-pressed={active}
                  onClick={() => onPreviewChannelChange(ch)}
                  className={
                    active
                      ? 'rounded px-2 py-0.5 text-xs font-medium bg-card text-foreground shadow-xs'
                      : 'rounded px-2 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground'
                  }
                >
                  {displayChannel ? displayChannel(ch) : ch}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      {invalid.length ? (
        <p
          role='alert'
          className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
        >
          {[
            ...(unknown.length
              ? [
                  t('templates.unknownVariables', {
                    variables: unknown.join(', '),
                  }),
                ]
              : []),
            ...(braces.length
              ? [
                  t('templates.unmatchedBraces', {
                    braces: braces.join(', '),
                    example: '{{name}}',
                  }),
                ]
              : []),
          ].join(' ')}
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
          {appendsLink ? (
            <p className='pt-1 text-xs text-muted-foreground'>
              {t('templates.emailAutoLinkHint')}
            </p>
          ) : null}
        </div>
      ) : (
        <div className='h-16 rounded-lg bg-muted' />
      )}
    </section>
  );
}
