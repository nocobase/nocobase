import {
  copyText,
  useClientApplication,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { BotIcon, CircleAlertIcon, CopyIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

import { INTEGRATIONS_NS } from '../constants.js';
import {
  declarationTitle,
  fillPrompt,
  localize,
  registerCommand,
} from '../pages/model.js';
import type {
  IntegrationCatalogEntryView,
  IntegrationCatalogMetaView,
} from '../types.js';

/**
 * How to enable a card's plugins that are installed but not registered. With one, it is the Plugins page's enable
 * dialog: the register command, the plugins it needs first included, and how it takes effect; or, with a prompt in its
 * manifest, the prompt for a development agent, its variables filled in, to edit and copy. With several, each under the
 * names of what it brings.
 */
export function EnableDialog({
  entries,
  title,
  meta,
  onClose,
}: {
  readonly entries: readonly IntegrationCatalogEntryView[];
  readonly title: string;
  readonly meta: IntegrationCatalogMetaView | undefined;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const [only] = entries;
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className='gap-3 sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('enable.title', { title })}</DialogTitle>
          {entries.length === 1 && only ? (
            <DialogDescription>
              <EnableDescription entry={only} />
            </DialogDescription>
          ) : null}
        </DialogHeader>
        {entries.length === 1 && only ? (
          <EnableInstructions
            entry={only}
            title={title}
            meta={meta}
            describe={false}
          />
        ) : (
          entries.map((entry) => (
            <section
              key={entry.packageName}
              aria-label={declarationTitle(entry, t)}
              className='flex flex-col gap-3'
            >
              <h3 className='text-sm font-medium'>
                {declarationTitle(entry, t)}
              </h3>
              <EnableInstructions entry={entry} title={title} meta={meta} />
            </section>
          ))
        )}
        <DialogFooter>
          <Button onClick={onClose}>{t('enable.close')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The prompt an entry's manifest gives, its variables filled in; null without one. */
function usePrompt(
  entry: IntegrationCatalogEntryView,
  meta: IntegrationCatalogMetaView | undefined,
): string | null {
  const { i18n } = useTranslation(INTEGRATIONS_NS);
  const { config } = useClientApplication();
  if (!entry.prompt) return null;
  const configuredTitle = config.get<unknown>('app.title');
  return fillPrompt(localize(entry.prompt, i18n.language) ?? '', {
    registerCommand: registerCommand(entry.register),
    appName:
      typeof configuredTitle === 'string' && configuredTitle.trim()
        ? configuredTitle.trim()
        : document.title.trim() || 'NocoBase',
    origin: meta?.publicOrigin ?? window.location.origin,
    basePath: meta?.publicBasePath ?? '',
  });
}

/** What enabling the plugin takes, in one sentence. */
function EnableDescription({
  entry,
}: {
  readonly entry: IntegrationCatalogEntryView;
}): string {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return entry.registrationUnknown
    ? t('enable.unknown')
    : entry.prompt
      ? t('enable.promptDescription')
      : t('enable.description');
}

/**
 * How to enable one plugin that declares a card: in its card's dialog, and in its tab on the page of a card another
 * plugin of which is registered. `title` is the card's.
 */
export function EnableInstructions({
  entry,
  title,
  meta,
  describe = true,
}: {
  readonly entry: IntegrationCatalogEntryView;
  readonly title: string;
  readonly meta: IntegrationCatalogMetaView | undefined;
  /** Whether to say what enabling takes; the dialog says it as its description. */
  readonly describe?: boolean;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const contentRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'copied' | 'failed'>();
  const command = registerCommand(entry.register);
  const prompt = usePrompt(entry, meta);
  const required = entry.register.filter((name) => name !== entry.packageName);
  return (
    <div ref={contentRef} className='flex flex-col gap-3'>
      {describe ? (
        <p className='text-sm text-muted-foreground'>
          <EnableDescription entry={entry} />
        </p>
      ) : null}
      {entry.registrationUnknown ? null : prompt !== null ? (
        <PromptBox prompt={prompt} />
      ) : (
        <>
          <div className='flex items-start gap-2 rounded-lg bg-muted px-3 py-2 font-mono text-xs'>
            <code className='block min-w-0 flex-1 break-words whitespace-pre-wrap select-all'>
              {command}
            </code>
          </div>
          {required.length > 0 ? (
            <p className='flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground'>
              <CircleAlertIcon className='mt-px size-3.5 shrink-0' />
              <span>
                {t('enable.requires', { title, names: required.join(', ') })}
              </span>
            </p>
          ) : null}
          <ol className='list-decimal space-y-1 pl-5 text-xs text-muted-foreground'>
            <li>{t('enable.development')}</li>
            <li>
              {meta?.deployed ? t('enable.liveDeployed') : t('enable.live')}
            </li>
            <li>{t('enable.data')}</li>
          </ol>
          <div>
            <Button
              variant='outline'
              size='sm'
              onClick={() => {
                // Copied from inside the element, which a dialog's focus trap allows.
                void copyText(command, {
                  container: contentRef.current ?? undefined,
                }).then((done) => setCopied(done ? 'copied' : 'failed'));
              }}
            >
              <CopyIcon aria-hidden />
              {copied === 'copied' ? t('enable.copied') : t('enable.copy')}
            </Button>
          </div>
        </>
      )}
      {copied === 'failed' ? (
        <p role='alert' className='text-xs text-destructive'>
          {t('enable.copyFailed')}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The prompt for a development agent, editable before it is copied, as the Authentication pages show theirs. An edit
 * lasts until the prompt itself changes.
 */
export function PromptBox({
  prompt,
}: {
  readonly prompt: string;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const toaster = useToaster();
  const [draft, setDraft] = useState<{
    readonly base: string;
    readonly text: string;
  }>();
  const text = draft?.base === prompt ? draft.text : prompt;
  return (
    <div>
      <div className='overflow-hidden rounded-lg border bg-background'>
        <div className='flex items-center gap-2 border-b bg-muted/50 px-3 py-2'>
          <BotIcon className='size-4 text-muted-foreground' aria-hidden />
          <span className='text-sm font-semibold'>{t('prompt.title')}</span>
          <Button
            size='sm'
            className='ml-auto'
            onClick={() => {
              void copyText(text).then((done) => {
                if (done)
                  toaster.show({ type: 'success', title: t('prompt.copied') });
              });
            }}
          >
            <CopyIcon aria-hidden />
            {t('prompt.copy')}
          </Button>
        </div>
        <textarea
          aria-label={t('prompt.label')}
          className='block max-h-[50vh] min-h-56 w-full resize-y bg-transparent px-3 py-2 text-sm leading-6 outline-none [field-sizing:content] focus-visible:bg-primary/5'
          value={text}
          spellCheck={false}
          onChange={(event) =>
            setDraft({ base: prompt, text: event.target.value })
          }
        />
      </div>
      <p className='mt-1 text-xs text-muted-foreground'>{t('prompt.hint')}</p>
    </div>
  );
}
