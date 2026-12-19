/**
 * What an agent wrote, as compact prose: the installed `markdown-view`, with `mermaid` code blocks drawn as diagrams and
 * every other code block under a bar naming its language with a copy button. Tables scroll sideways in their own box.
 */
import { copyText } from '@nocobase/app-client';
import { MermaidDiagram } from '@nocobase/markdown-mermaid';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { Button } from '../components/ui/button.js';
import { useChatTranslation } from './chat-i18n.js';
import { MarkdownView } from './components/markdown-view.js';

function CodeBlock({
  language,
  source,
  block,
}: {
  readonly language: string | null;
  readonly source: string;
  readonly block: ReactNode;
}): ReactElement {
  const { t } = useChatTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <div
      className='my-2 min-w-0 overflow-hidden rounded-lg border bg-muted/40 [&_pre]:my-0 [&_pre]:rounded-none [&_pre]:bg-transparent'
      data-chat-code={language ?? ''}
    >
      <div className='flex h-7 items-center justify-between gap-2 border-b bg-muted px-2.5 text-[11px] text-muted-foreground'>
        <span className='font-mono'>{language ?? ''}</span>
        <Button
          type='button'
          variant='ghost'
          size='xs'
          className='h-5 text-[11px] text-muted-foreground'
          onClick={() => {
            void copyText(source).then((done) => {
              if (!done) return;
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? (
            <CheckIcon data-icon='inline-start' />
          ) : (
            <CopyIcon data-icon='inline-start' />
          )}
          {t(copied ? 'chat.code.copied' : 'chat.code.copy')}
        </Button>
      </div>
      {block}
    </div>
  );
}

export function ChatMarkdown({
  content,
  className,
}: {
  readonly content: string;
  readonly className?: string;
}): ReactElement {
  return (
    <MarkdownView
      content={content}
      {...(className ? { className } : {})}
      renderCodeBlock={(code, block) =>
        code.language === 'mermaid' ? (
          <MermaidDiagram
            source={code.source}
            fallback={block}
            className='my-2 overflow-x-auto [&_svg]:mx-auto'
          />
        ) : (
          <CodeBlock
            language={code.language}
            source={code.source}
            block={block}
          />
        )
      }
    />
  );
}
