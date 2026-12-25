import { useApiClient, useClientApplication } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowUpRightIcon,
  InfoIcon,
  RefreshCwIcon,
  TerminalIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { cliEnvPrefixOf } from '../../shared/cli-access.js';
import { AgTag } from '../components/ag-tag.js';
import { CommandLine } from '../components/command-line.js';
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
import { Spinner } from '../components/ui/spinner.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { errorText, useNotify } from '../hooks/use-notify.js';
import { cliInstallCommand, guessSystem, shellQuote } from '../lib/install.js';
import { agentsQueryClient } from '../query.js';
import {
  offersCli,
  setCliDialogOpen,
  useCliDialogOpen,
  useCliInfo,
  useSaveCliSettings,
  type AgentsCliInfo,
} from '../shell/cli-entry-store.js';

interface DownloadTokenPayload {
  readonly token: string;
  readonly expiresAt: string;
  readonly maxDownloads: number;
}

type ManualPlatform = 'unix' | 'windows';

export interface CliInstallDialogProps {
  readonly info?: AgentsCliInfo;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

function resolveServerUrl(basename: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:13000';
  const normalizedBase =
    basename === '/' ? '' : `/${basename.replace(/^\/+|\/+$/gu, '')}`;
  return `${origin.replace(/\/+$/u, '')}${normalizedBase}`;
}

function buildAgentPrompt(
  t: (key: string, options?: Record<string, unknown>) => string,
  info: AgentsCliInfo,
  serverUrl: string,
  installLine: string,
  loginLine: string,
): string {
  const steps: string[] = [
    t('cli.promptSteps.checkNode'),
    t('cli.promptSteps.install', { installCommand: installLine }),
    ...(info.hasSkills ? [t('cli.promptSteps.skills', { bin: info.bin })] : []),
    t('cli.promptSteps.login', { loginCommand: loginLine }),
    t('cli.promptSteps.verify', { bin: info.bin }),
  ];
  const numbered = steps
    .map((step, index) => `${index + 1}. ${step}`)
    .join('\n');
  return `${t('cli.promptIntro', {
    appName: info.displayName,
    bin: info.bin,
    serverUrl,
  })}\n\n${numbered}`;
}

export function CliInstallDialog({
  info: propInfo,
  open: propOpen,
  onOpenChange: propOnOpenChange,
}: CliInstallDialogProps = {}): ReactElement | null {
  const storeOpen = useCliDialogOpen();
  const { info: storeInfo, userId } = useCliInfo();
  const open = propOpen ?? storeOpen;
  const onOpenChange = propOnOpenChange ?? setCliDialogOpen;
  const info = propInfo ?? storeInfo;
  const controlled = propInfo !== undefined;

  const api = useApiClient();
  const { runtime } = useClientApplication();
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const notify = useNotify();
  const save = useSaveCliSettings();

  const [platform, setPlatform] = useState<ManualPlatform>(() =>
    typeof navigator !== 'undefined' &&
    guessSystem(navigator.userAgent) === 'windows'
      ? 'windows'
      : 'unix',
  );

  const serverUrl = useMemo(
    () => resolveServerUrl(runtime.basename),
    [runtime.basename],
  );

  const canMint =
    open &&
    Boolean(userId) &&
    Boolean(info?.enabled && info.allowed && info.available);

  const {
    data: tokenData,
    error: rawError,
    isPending: minting,
    mutate: mintToken,
    reset: resetToken,
  } = useMutation(
    {
      mutationFn: async () => {
        const response = await api.request<{
          readonly data: DownloadTokenPayload;
        }>({
          path: 'agents/dist/downloadTokens',
          method: 'POST',
        });
        return response.data;
      },
    },
    agentsQueryClient(),
  );

  useEffect(() => {
    if (!canMint) {
      resetToken();
      return;
    }
    mintToken();
  }, [canMint, userId, mintToken, resetToken]);

  if (!info || (!controlled && !offersCli(info))) {
    return null;
  }

  const mintError = rawError
    ? errorText(t, rawError, t('cli.tokenError'))
    : null;

  const quotedServer = shellQuote(serverUrl);
  const installLine = tokenData
    ? cliInstallCommand(serverUrl, tokenData.token)
    : cliInstallCommand(serverUrl, '<download-token>');
  const loginLine = `${info.bin} login --server ${quotedServer}`;
  const skillsLine = `${info.bin} skills install`;
  const verifyLine = `${info.bin} whoami && ${info.bin} --help`;
  const envPrefix = info.envPrefix ?? cliEnvPrefixOf(info.bin);
  const apiKeyLines = [
    `export ${envPrefix}_SERVER=${quotedServer}`,
    `export ${envPrefix}_API_KEY=<your-api-key>`,
    `${info.bin} whoami`,
  ].join('\n');
  const agentPrompt = tokenData
    ? buildAgentPrompt(t, info, serverUrl, installLine, loginLine)
    : '';
  const verifyStepNumber = info.hasSkills ? 4 : 3;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid='agents-cli-dialog'
        className='max-h-[85vh] overflow-y-auto sm:max-w-2xl'
      >
        <DialogHeader>
          <div className='flex flex-wrap items-center gap-2 pr-6'>
            <TerminalIcon className='size-4 text-muted-foreground' />
            <DialogTitle>
              {t('cli.dialogTitle', { appName: info.displayName })}
            </DialogTitle>
            <Badge variant='secondary' className='font-mono text-xs'>
              {info.bin}
            </Badge>
            {info.version ? (
              <Badge variant='outline' className='font-mono text-xs'>
                v{info.version}
              </Badge>
            ) : null}
            {info.readOnly ? (
              <AgTag tone='amber' data-testid='agents-cli-dialog-read-only'>
                {t('cli.readOnlyBadge')}
              </AgTag>
            ) : null}
          </div>
          <DialogDescription>
            {!info.enabled
              ? t('cli.disabledDescription')
              : info.available
                ? t('cli.dialogDescription', {
                    appName: info.displayName,
                    bin: info.bin,
                  })
                : t('cli.unavailableDescription', { bin: info.bin })}
          </DialogDescription>
        </DialogHeader>

        {!info.enabled ? (
          <>
            <Alert data-testid='agents-cli-dialog-disabled'>
              <TriangleAlertIcon />
              <AlertTitle>{t('cli.disabledTitle')}</AlertTitle>
              <AlertDescription>
                {t('cli.disabledDescription')}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                {t('cli.later')}
              </Button>
              {info.canManageAccess ? (
                <Button
                  data-testid='agents-cli-enable-now'
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate(
                      { enabled: true },
                      {
                        onSuccess: () => notify.success(t('cli.enabledToast')),
                        onError: (error) => notify.error(error),
                      },
                    )
                  }
                >
                  {t('cli.enableNow')}
                </Button>
              ) : null}
            </DialogFooter>
          </>
        ) : !info.available ? (
          <div className='space-y-4'>
            <Alert>
              <AlertTitle>{t('cli.unavailableTitle')}</AlertTitle>
              <AlertDescription>
                {t('cli.unavailableHint', { bin: info.bin })}
              </AlertDescription>
            </Alert>
            <div className='space-y-2'>
              <p className='text-xs font-medium text-muted-foreground'>
                {t('cli.buildUniversalLabel')}
              </p>
              <CommandLine command='pnpm nocobase cli build --universal' />
            </div>
            <div className='space-y-2'>
              <p className='text-xs font-medium text-muted-foreground'>
                {t('cli.linkLocalLabel')}
              </p>
              <CommandLine command='pnpm nocobase cli link' />
            </div>
          </div>
        ) : (
          <div className='min-w-0 space-y-4'>
            {info.allowed ? (
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground'>
                <span>
                  {t('cli.prerequisites', {
                    maxDownloads: tokenData?.maxDownloads ?? 3,
                  })}
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  disabled={minting}
                  onClick={() => mintToken()}
                >
                  <RefreshCwIcon
                    className={minting ? 'size-3.5 animate-spin' : 'size-3.5'}
                  />
                  {t('cli.regenerateToken')}
                </Button>
              </div>
            ) : (
              <Alert>
                <InfoIcon />
                <AlertDescription>
                  {t('cli.usePermissionHint')}
                </AlertDescription>
              </Alert>
            )}

            {mintError ? (
              <Alert variant='destructive'>
                <AlertTitle>{t('cli.tokenError')}</AlertTitle>
                <AlertDescription>{mintError}</AlertDescription>
              </Alert>
            ) : minting && !tokenData ? (
              <div className='flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground'>
                <Spinner />
                <span>{t('cli.mintingToken')}</span>
              </div>
            ) : tokenData || !info.allowed ? (
              <Tabs defaultValue={info.allowed ? 'agent' : 'apiKey'}>
                <TabsList>
                  {info.allowed ? (
                    <TabsTrigger value='agent'>
                      {t('cli.tabs.agent')}
                    </TabsTrigger>
                  ) : null}
                  <TabsTrigger value='manual'>
                    {t('cli.tabs.manual')}
                  </TabsTrigger>
                  <TabsTrigger value='apiKey'>
                    {t('cli.tabs.apiKey')}
                  </TabsTrigger>
                </TabsList>

                {info.allowed ? (
                  <TabsContent value='agent' className='mt-3 space-y-2'>
                    <p className='text-xs text-muted-foreground'>
                      {t('cli.agentTabHint')}
                    </p>
                    <CommandLine command={agentPrompt} expanded />
                  </TabsContent>
                ) : null}

                <TabsContent value='manual' className='mt-3 space-y-4'>
                  <div className='flex items-center gap-2'>
                    <Button
                      variant={platform === 'unix' ? 'secondary' : 'ghost'}
                      size='sm'
                      onClick={() => setPlatform('unix')}
                    >
                      {t('cli.platforms.unix')}
                    </Button>
                    <Button
                      variant={platform === 'windows' ? 'secondary' : 'ghost'}
                      size='sm'
                      onClick={() => setPlatform('windows')}
                    >
                      {t('cli.platforms.windows')}
                    </Button>
                  </div>
                  {platform === 'windows' ? (
                    <p className='text-xs text-muted-foreground'>
                      {t('cli.wslNote')}
                    </p>
                  ) : null}

                  <div className='space-y-1.5'>
                    <p className='text-xs font-medium'>
                      {`1. ${t('cli.steps.install')}`}
                    </p>
                    <CommandLine command={installLine} />
                  </div>

                  <div className='space-y-1.5'>
                    <p className='text-xs font-medium'>
                      {`2. ${t('cli.steps.login')}`}
                    </p>
                    <CommandLine command={loginLine} />
                  </div>

                  {info.hasSkills ? (
                    <div className='space-y-1.5'>
                      <p className='text-xs font-medium'>
                        {`3. ${t('cli.steps.skills')}`}
                      </p>
                      <CommandLine command={skillsLine} />
                    </div>
                  ) : null}

                  <div className='space-y-1.5'>
                    <p className='text-xs font-medium'>
                      {`${verifyStepNumber}. ${t('cli.steps.verify')}`}
                    </p>
                    <CommandLine command={verifyLine} />
                  </div>
                </TabsContent>

                <TabsContent value='apiKey' className='mt-3 space-y-3'>
                  <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground'>
                    <span className='min-w-0 flex-1'>
                      {t('cli.apiKeyTabHint', { prefix: envPrefix })}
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
                      {t('cli.manageKeys')}
                      <ArrowUpRightIcon className='size-3.5' />
                    </Button>
                  </div>
                  <CommandLine command={apiKeyLines} />
                </TabsContent>
              </Tabs>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default CliInstallDialog;
