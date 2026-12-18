import { useTranslation } from '@nocobase/i18n/client';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import {
  Component,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { MailMessage } from '../mail-client.js';
import { observeMailBodyTheme } from '../lib/mail-body-theme.js';
import { createMailMessageDocument } from '../lib/mail-message-document.js';

interface MailHtmlBodyProps {
  readonly message: Pick<
    MailMessage,
    'accountId' | 'id' | 'attachments' | 'html'
  >;
  readonly title: string;
  readonly scope?: 'personal' | 'management';
  readonly collapseQuotes?: boolean;
}

/** Renders a message body; a body that fails to render never takes the workspace down. */
export function MailHtmlBody(props: MailHtmlBodyProps): ReactElement {
  return (
    <MailHtmlBodyBoundary
      key={`${props.message.accountId}:${props.message.id}`}
      fallback={<MailHtmlBodyUnavailable />}
    >
      <MailHtmlBodyFrame {...props} />
    </MailHtmlBodyBoundary>
  );
}

class MailHtmlBodyBoundary extends Component<
  { readonly children: ReactNode; readonly fallback: ReactNode },
  { readonly failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function MailHtmlBodyUnavailable(): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <p role='alert' className='mt-4 text-sm text-muted-foreground'>
      {t('workspace.bodyUnavailable', {
        defaultValue: 'The message body could not be displayed.',
      })}
    </p>
  );
}

function MailHtmlBodyFrame({
  message,
  title,
  scope = 'personal',
  collapseQuotes = true,
}: MailHtmlBodyProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const quoteLabel = collapseQuotes
    ? t('workspace.quotedContent', { defaultValue: 'Quoted content' })
    : undefined;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const { accountId, id, attachments, html } = message;
  const source = useMemo(
    () =>
      createMailMessageDocument(
        { accountId, id, attachments },
        html ?? '',
        scope,
        quoteLabel,
      ),
    [accountId, id, attachments, html, scope, quoteLabel],
  );

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let observer: ResizeObserver | undefined;
    let stopTheme: (() => void) | undefined;
    let animationFrame: number;

    const measureWhenReady = (): void => {
      const document = frame.contentDocument;
      // The initial about:blank document is replaced asynchronously. Measure
      // srcdoc as soon as parsing finishes, without waiting for remote images.
      if (
        document?.URL !== 'about:srcdoc' ||
        document.readyState === 'loading' ||
        !document.body
      ) {
        animationFrame = requestAnimationFrame(measureWhenReady);
        return;
      }
      stopTheme = observeMailBodyTheme(frame, document);
      const body = document.body;
      const contentHeight = (): number => {
        const style = frame.contentWindow?.getComputedStyle(body);
        const margin =
          Number.parseFloat(style?.marginTop ?? '0') +
          Number.parseFloat(style?.marginBottom ?? '0');
        return Math.ceil(
          Math.max(
            body.scrollHeight + margin,
            // The margins of the first and last element collapse out of the body, but not out of the root element.
            document.documentElement.getBoundingClientRect().height,
          ),
        );
      };
      let settled: number | undefined;
      const resize = (): void => {
        const height = contentHeight();
        if (height === settled) return;
        frame.style.height = `${Math.max(96, height)}px`;
        // Content sized by the frame, such as `min-height: 100vh`, grew with it just now. Following that would never end.
        settled = contentHeight();
      };
      resize();
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(resize);
        observer.observe(body);
      }
    };
    animationFrame = requestAnimationFrame(measureWhenReady);
    return () => {
      cancelAnimationFrame(animationFrame);
      observer?.disconnect();
      stopTheme?.();
    };
  }, [source]);

  return (
    <iframe
      key={source}
      ref={frameRef}
      title={title}
      className='mt-4 block min-h-24 w-full border-0 bg-transparent text-inherit'
      // Same-origin access is for measuring height and authenticated CID images.
      // Never add allow-scripts: sender CSS belongs exclusively inside this frame.
      sandbox='allow-same-origin allow-popups allow-popups-to-escape-sandbox'
      referrerPolicy='no-referrer'
      srcDoc={source}
    />
  );
}
