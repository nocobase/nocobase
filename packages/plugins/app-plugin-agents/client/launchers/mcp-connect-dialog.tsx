import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CheckIcon,
  CopyIcon,
  ArrowUpRightIcon,
  PlugIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { MCP_META_TOOLS, type McpInfo } from '../../shared/mcp.js';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { useNotify } from '../hooks/use-notify.js';
import {
  mcpEndpointUrl,
  useSaveMcpSettings,
} from '../shell/mcp-entry-store.js';
import {
  MCP_CLIENT_TABS as TABS,
  mcpClientSnippet,
  type ClientTab,
  type SnippetText,
} from './mcp-snippets.js';

/** A copy button that turns into a check for two seconds. */
export function CopyButton({
  value,
  label,
  copiedLabel,
  testId,
}: {
  readonly value: string;
  readonly label: string;
  readonly copiedLabel: string;
  readonly testId?: string;
}): ReactElement {
  const notify = useNotify();
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant='ghost'
      size='icon-sm'
      type='button'
      data-testid={testId}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      onClick={() =>
        void copyText(value).then((done) => {
          setCopied(done);
          if (done) {
            notify.success(copiedLabel);
            window.setTimeout(() => setCopied(false), 2000);
          } else notify.error(null, t('command.copyFailed'));
        })
      }
    >
      {copied ? (
        <CheckIcon className='text-[oklch(0.6_0.15_155)]' />
      ) : (
        <CopyIcon />
      )}
    </Button>
  );
}

/** The meta-tools a client gets, as code chips. */
export function MetaTools({ label }: { readonly label: string }): ReactElement {
  return (
    <div className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
      <span>{label}</span>
      {MCP_META_TOOLS.map((tool) => (
        <code
          key={tool}
          className='rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground'
        >
          {tool}
        </code>
      ))}
    </div>
  );
}

function Step({
  number,
  title,
  aside,
  children,
}: {
  readonly number: number;
  readonly title: string;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='space-y-2'>
      <div className='flex items-center gap-2 text-sm font-medium'>
        <span className='inline-flex size-5 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground'>
          {number}
        </span>
        <span>{title}</span>
        {aside ? <span className='ml-auto'>{aside}</span> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * "Use in MCP client": the endpoint, where to get an API key, and the configuration of common clients. While the MCP
 * Server is off it says so, and offers a manager to turn it on.
 */
export function McpConnectDialog({
  info,
  open,
  onOpenChange,
}: {
  readonly info: McpInfo;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const notify = useNotify();
  const save = useSaveMcpSettings();
  const [tab, setTab] = useState<ClientTab>('claudeCode');
  const url = mcpEndpointUrl(info.endpoint);
  const text: SnippetText = (key, values) =>
    t(`mcp.dialog.snippets.${key}`, values);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid='agents-mcp-dialog'
        className='max-h-[85vh] overflow-y-auto sm:max-w-2xl'
      >
        <DialogHeader>
          <div className='flex flex-wrap items-center gap-2 pr-6'>
            <PlugIcon className='size-4 text-muted-foreground' />
            <DialogTitle>
              {t('mcp.dialog.title', { appName: info.appName })}
            </DialogTitle>
            <Badge variant='secondary'>MCP</Badge>
            <Badge variant='outline' className='font-mono text-xs'>
              Streamable HTTP
            </Badge>
          </div>
          <DialogDescription>{t('mcp.dialog.description')}</DialogDescription>
        </DialogHeader>

        {!info.enabled ? (
          <>
            <Alert>
              <TriangleAlertIcon />
              <AlertTitle>{t('mcp.dialog.disabledTitle')}</AlertTitle>
              <AlertDescription>
                {t('mcp.dialog.disabledDescription')}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                {t('mcp.dialog.later')}
              </Button>
              {info.canManage ? (
                <Button
                  data-testid='agents-mcp-enable-now'
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate(
                      { enabled: true },
                      {
                        onSuccess: () =>
                          notify.success(t('mcp.dialog.enabled')),
                        onError: (error) => notify.error(error),
                      },
                    )
                  }
                >
                  {t('mcp.dialog.enableNow')}
                </Button>
              ) : null}
            </DialogFooter>
          </>
        ) : (
          // min-w-0: a long snippet line scrolls inside its block instead of widening the dialog's grid.
          <div className='min-w-0 space-y-5'>
            <Step
              number={1}
              title={t('mcp.dialog.step1')}
              aside={
                info.readOnly ? (
                  <Badge
                    variant='outline'
                    className='border-transparent bg-[oklch(0.96_0.05_85)] text-[oklch(0.52_0.12_65)]'
                  >
                    {t('mcp.dialog.readOnlyBadge')}
                  </Badge>
                ) : null
              }
            >
              <div className='flex items-center gap-2 rounded-lg border bg-muted py-1 pr-1 pl-3'>
                <code
                  data-testid='agents-mcp-dialog-endpoint'
                  className='min-w-0 flex-1 truncate font-mono text-xs'
                >
                  {url}
                </code>
                <CopyButton
                  value={url}
                  label={t('mcp.endpoint.copy')}
                  copiedLabel={t('mcp.endpoint.copied')}
                />
              </div>
            </Step>

            <Step number={2} title={t('mcp.dialog.step2')}>
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground'>
                <span className='min-w-0 flex-1'>
                  {t('mcp.dialog.step2Hint')}
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  render={
                    <Link
                      to='/me/api-keys'
                      onClick={() => onOpenChange(false)}
                    />
                  }
                  nativeButton={false}
                >
                  {t('mcp.dialog.manageKeys')}
                  <ArrowUpRightIcon className='size-3.5' />
                </Button>
              </div>
            </Step>

            <Step number={3} title={t('mcp.dialog.step3')}>
              <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as ClientTab)}
              >
                <TabsList>
                  {TABS.map((name) => (
                    <TabsTrigger
                      key={name}
                      value={name}
                      data-testid={`agents-mcp-tab-${name}`}
                    >
                      {t(`mcp.dialog.tabs.${name}`)}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {TABS.map((name) => {
                  const snippet = mcpClientSnippet(name, url, text);
                  return (
                    <TabsContent key={name} value={name} className='mt-3'>
                      <div className='flex items-start gap-2 rounded-lg border bg-muted p-2 pl-3'>
                        <pre
                          data-testid={`agents-mcp-snippet-${name}`}
                          className={
                            name === 'prompt'
                              ? 'min-w-0 flex-1 py-1 text-xs whitespace-pre-wrap'
                              : 'min-w-0 flex-1 overflow-x-auto py-1 font-mono text-xs whitespace-pre'
                          }
                        >
                          {snippet}
                        </pre>
                        <CopyButton
                          value={snippet}
                          testId={`agents-mcp-copy-${name}`}
                          label={t(
                            name === 'prompt'
                              ? 'mcp.dialog.copyPrompt'
                              : 'mcp.dialog.copySnippet',
                          )}
                          copiedLabel={t(
                            name === 'prompt'
                              ? 'mcp.dialog.promptCopied'
                              : 'mcp.dialog.snippetCopied',
                          )}
                        />
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </Step>

            <MetaTools label={t('mcp.dialog.tools')} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
