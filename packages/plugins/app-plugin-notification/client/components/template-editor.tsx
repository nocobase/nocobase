import { useEffect, useRef, useState, type ReactElement } from 'react';

import type {
  NotificationTemplateEdition,
  NotificationTemplatePreview,
  NotificationTemplateView,
} from '@nocobase/notification/shared';
import { useSettingsApi } from '../settings/hooks.js';
import { failureMessage, useNotificationText } from '../text.js';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';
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
  previewChannelType,
  previewChannels,
  onPreviewChannelChange,
  displayChannel,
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
  readonly previewChannelType?: string;
  readonly previewChannels?: readonly string[];
  readonly onPreviewChannelChange?: (channel: string) => void;
  readonly displayChannel?: (channel: string) => string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly edition: NotificationTemplateEdition;
  readonly variables: NotificationTemplateView['variables'];
  readonly draft: TemplateDraft;
  readonly onChange: (draft: TemplateDraft) => void;
  readonly disabled?: boolean;
}): ReactElement {
  const { t, text } = useNotificationText();
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const insertionTarget = useRef<HTMLInputElement | HTMLTextAreaElement | null>(
    null,
  );
  type Variable = (typeof variables)[number];
  const groups = new Map<string, Variable[]>();
  for (const variable of variables) {
    const label = variable.group ? text(variable.group) : '';
    const entries = groups.get(label);
    if (entries) entries.push(variable);
    else groups.set(label, [variable]);
  }
  const unknown = unknownVariables(`${draft.title}\n${draft.body}`, variables);
  const insert = (part: keyof TemplateDraft, name: string) => {
    const field = part === 'title' ? titleRef.current : bodyRef.current;
    insertionTarget.current = field;
    const value = draft[part];
    const placeholder = `{{${name}}}`;
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? start;
    onChange({
      ...draft,
      [part]: value.slice(0, start) + placeholder + value.slice(end),
    });
    const caret = start + placeholder.length;
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(caret, caret);
    });
  };
  const fieldHeader = (part: keyof TemplateDraft, label: string) => {
    const item = (variable: Variable) => (
      <DropdownMenuItem
        key={variable.name}
        onClick={() => insert(part, variable.name)}
      >
        {text(variable.description)}
      </DropdownMenuItem>
    );
    return (
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <label htmlFor={`${id}-${part}`} className='text-sm font-medium'>
          {label}
        </label>
        {variables.length ? (
          <DropdownMenu
            onOpenChange={(open) => {
              if (open) insertionTarget.current = null;
            }}
          >
            <DropdownMenuTrigger
              aria-label={`${t('templates.insertVariable')} (${label})`}
              disabled={disabled}
              render={<Button type='button' size='xs' variant='outline' />}
            >
              {t('templates.insertVariable')}
              <ChevronDown aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className='w-max max-w-[min(20rem,var(--available-width))] [overflow-wrap:anywhere]'
              finalFocus={() => insertionTarget.current ?? true}
            >
              {Array.from(groups, ([group, entries]) =>
                group ? (
                  <DropdownMenuSub key={group}>
                    <DropdownMenuSubTrigger>{group}</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className='max-h-[min(22rem,var(--available-height))] max-w-[min(20rem,var(--available-width))] [overflow-wrap:anywhere]'>
                      {entries.map(item)}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                ) : (
                  entries.map(item)
                ),
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    );
  };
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
          onChange={(event) =>
            onChange({ ...draft, title: event.target.value })
          }
        />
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
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
        />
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
        draft={draft}
        appendsLink={
          !channelType &&
          variables.some(
            ({ name, appendedTo }) =>
              appendedTo?.includes(previewChannelType ?? '') &&
              !(
                draft.body.trim() ? draft.body : edition.defaults.body
              ).includes(`{{${name}}}`),
          )
        }
        unknown={unknown}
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
  draft,
  appendsLink,
  unknown,
}: {
  readonly id: string;
  readonly locale: string;
  readonly channelType?: string;
  readonly previewChannelType?: string;
  readonly previewChannels?: readonly string[];
  readonly onPreviewChannelChange?: (channel: string) => void;
  readonly displayChannel?: (channel: string) => string;
  readonly savedPreview?: NotificationTemplatePreview;
  readonly draft: TemplateDraft;
  readonly appendsLink: boolean;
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
    previewChannelType,
    draft.title,
    draft.body,
  ]);
  useEffect(() => {
    if (savedPreview || unknown.length) return;
    let current = true;
    const timer = setTimeout(() => {
      api.previewKind(id, locale, draft, channelType, previewChannelType).then(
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
