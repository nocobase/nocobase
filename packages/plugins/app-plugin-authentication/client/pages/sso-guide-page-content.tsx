import type { useTranslation } from '@nocobase/i18n/client';
import {
  copyText,
  usePageBreadcrumb,
  useClientApplication,
  useToaster,
} from '@nocobase/app-client';
import { CopyIcon } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';
import { Link, useResolvedPath, useSearchParams } from 'react-router';

import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group.js';
import { Spinner } from '../components/ui/spinner.js';
import { useAuthenticationSettings } from '../settings/data.js';
import { guideContext, providerPrompt } from './agent-prompts.js';
import { PromptBox } from './prompt-box.js';
import {
  SOCIAL_PROVIDER_IDS,
  ssoCallbackUrl,
  toAuthenticatorName,
  variablePrefix,
  type SsoConfigType,
} from './sso-config.js';
import { GuideStep, PublicOriginWarning, SettingsLoadError } from './shared.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';

interface Preset {
  readonly id: string;
  /** A brand name, shown as it is. */
  readonly name: string;
  /** A name with a translation, under `sso.presets`, in place of `name`. */
  readonly translated?: true;
  readonly discoveryUrl?: string;
  /** How the prompt connects it, when it is not the way of the guide's other providers. */
  readonly type?: SsoConfigType;
  /** "Other": the name follows the identifier the administrator types. */
  readonly other?: true;
}

const OIDC_PRESETS: readonly Preset[] = [
  { id: 'feishu', name: 'Feishu', translated: true, type: 'feishu' },
  { id: 'dingtalk', name: 'DingTalk', translated: true, type: 'dingtalk' },
  { id: 'wecom', name: 'WeCom', translated: true, type: 'wecom' },
  {
    id: 'okta',
    name: 'Okta',
    discoveryUrl: 'https://<okta-domain>/.well-known/openid-configuration',
  },
  {
    id: 'entra',
    name: 'Microsoft Entra ID',
    discoveryUrl:
      'https://login.microsoftonline.com/<tenant-id>/v2.0/.well-known/openid-configuration',
  },
  { id: 'oidc', name: 'OIDC', other: true },
];

const SOCIAL_PRESETS: readonly Preset[] = [
  { id: 'github', name: 'GitHub' },
  { id: 'google', name: 'Google' },
  { id: 'microsoft', name: 'Microsoft' },
  { id: 'apple', name: 'Apple' },
  { id: 'custom', name: 'Other', other: true },
];

/**
 * The guide to turning on single sign-on (OIDC) or a social provider. It builds the callback URL from
 * `app.publicOrigin` and a prompt for a development agent that follows the provider and first sign-in chosen here; it
 * saves nothing, and the client secret is never typed in.
 */
export function SsoGuideContent({
  t,
}: Pick<ReturnType<typeof useTranslation>, 't'>): ReactElement {
  const [params] = useSearchParams();
  const type = params.get('type') === 'social' ? 'social' : 'sso';
  const title = type === 'social' ? t('sso.socialTitle') : t('sso.title');
  // The guide sits beside Authentication rather than under it, and one route serves both types, so the page declares
  // its trail.
  const settingsPath = useResolvedPath('..', { relative: 'path' }).pathname;
  usePageBreadcrumb([
    { label: t('settings.title'), to: settingsPath },
    { label: title },
  ]);
  // A guide of another type starts over: its choices do not carry across.
  return <SsoGuide key={type} t={t} type={type} title={title} />;
}

function SsoGuide({
  t,
  type,
  title,
}: Pick<ReturnType<typeof useTranslation>, 't'> & {
  readonly type: 'sso' | 'social';
  readonly title: string;
}): ReactElement {
  const settings = useAuthenticationSettings();
  const presets = type === 'social' ? SOCIAL_PRESETS : OIDC_PRESETS;
  const [preset, setPreset] = useState<Preset>(presets[0]);
  const [providerId, setProviderId] = useState(presets[0].id);
  const [signUp, setSignUp] = useState<'create' | 'existing'>('create');
  const fieldId = useId();
  const toaster = useToaster();

  const choose = (next: Preset): void => {
    setPreset(next);
    setProviderId(next.id);
  };
  // A social provider signs in under its own id, whatever its authenticator is called. Only Other is free.
  const locked = type === 'social' && !preset.other;
  // An empty name, and the one password accounts use, cannot name an authenticator.
  const id =
    locked || !providerId || providerId === 'credential'
      ? preset.id
      : providerId;
  const presetName = (item: Preset): string =>
    item.translated
      ? t(`sso.presets.${item.id}`, { defaultValue: item.name })
      : item.name;
  const name = preset.other ? id : presetName(preset);
  const context = guideContext({
    configuredTitle: useClientApplication().config.get<unknown>('app.title'),
    documentTitle: document.title,
    publicOrigin: settings.data?.app.publicOrigin.value ?? null,
    browserOrigin: window.location.origin,
  });
  const authBase =
    settings.data?.app.authBaseUrl ??
    `${window.location.origin}${settings.data?.app.authBasePath ?? '/api/auth'}`;
  const callback = ssoCallbackUrl(authBase, id);
  const prefix = variablePrefix(id);
  // Other covers what `type: social` has no preset for, such as gitlab, and whatever only `type: oidc` can connect.
  const promptType =
    preset.type ??
    (type === 'social' && !SOCIAL_PROVIDER_IDS.includes(id) ? 'oauth' : type);
  // Built only from settings that were read: a failed read leaves nothing to copy.
  const prompt = settings.data
    ? providerPrompt(t, {
        type: promptType,
        id,
        name,
        discoveryUrl: preset.discoveryUrl,
        signUp,
        callbackUrl: callback,
        appName: context.appName,
        origin: context.origin,
      })
    : '';
  const copy = (text: string): void => {
    void copyText(text).then((copied) => {
      if (copied) toaster.show({ type: 'success', title: t('sso.copied') });
    });
  };

  return (
    <PageContainer>
      <PageHeader title={title} description={t('sso.description')} />
      {settings.isPending ? (
        <div className='flex justify-center py-12'>
          <Spinner />
        </div>
      ) : settings.data === undefined ? (
        <SettingsLoadError
          onRetry={settings.refetch}
          retrying={settings.isFetching}
        />
      ) : (
        <div className='space-y-6 rounded-xl border bg-card p-4 sm:p-6'>
          <GuideStep label={t('sso.provider')}>
            <RadioGroup
              value={preset.id}
              onValueChange={(value) => {
                const next = presets.find((item) => item.id === value);
                if (next) choose(next);
              }}
              className='flex flex-wrap'
              aria-label={t('sso.provider')}
            >
              {presets.map((item) => (
                <label
                  key={item.id}
                  className='flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm has-data-checked:border-primary has-data-checked:bg-primary/5'
                >
                  <RadioGroupItem value={item.id} />
                  {item.other && type === 'social'
                    ? t('sso.other')
                    : presetName(item)}
                </label>
              ))}
            </RadioGroup>
          </GuideStep>
          <GuideStep
            label={
              <Label htmlFor={fieldId} className='leading-5 font-semibold'>
                {t('sso.id')}
              </Label>
            }
          >
            <Input
              id={fieldId}
              className='max-w-md read-only:cursor-default read-only:bg-muted read-only:text-muted-foreground'
              value={locked ? preset.id : providerId}
              readOnly={locked}
              aria-readonly={locked}
              onChange={(event) =>
                setProviderId(toAuthenticatorName(event.target.value))
              }
            />
            <p className='mt-1 text-xs text-muted-foreground'>
              {locked ? t('sso.idLocked', { name }) : t('sso.idHint')}
            </p>
          </GuideStep>
          <GuideStep label={t('sso.createApp', { name })}>
            <div className='flex items-center gap-2 rounded-lg border bg-muted px-3 py-2 text-sm text-foreground'>
              <span
                className='min-w-0 flex-1 font-mono break-all'
                data-testid='sso-callback'
              >
                {callback}
              </span>
              <Button
                size='sm'
                variant='outline'
                onClick={() => copy(callback)}
              >
                <CopyIcon aria-hidden />
                {t('sso.copy')}
              </Button>
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              {t('sso.callbackHint', { name })}
            </p>
            {context.originConfigured ? null : (
              <PublicOriginWarning>
                {t('sso.publicOriginMissing')}
              </PublicOriginWarning>
            )}
          </GuideStep>
          <GuideStep label={t('sso.firstSignIn')}>
            <RadioGroup
              value={signUp}
              onValueChange={(value) =>
                setSignUp(value as 'create' | 'existing')
              }
              className='max-w-2xl'
            >
              {(['create', 'existing'] as const).map((option) => (
                <label
                  key={option}
                  className='flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-data-checked:border-primary has-data-checked:bg-primary/5'
                >
                  <RadioGroupItem value={option} className='mt-0.5' />
                  <span>
                    <span className='block text-sm font-medium'>
                      {t(`sso.${option}`)}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      {t(`sso.${option}Hint`, { name })}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </GuideStep>
          <GuideStep label={t('sso.handOver')}>
            <PromptBox prompt={prompt} hint={t('sso.promptHint')} />
          </GuideStep>
          <GuideStep label={t('sso.deploy')}>
            <p className='pt-1.5 text-sm'>
              {t('sso.deployDescription', { prefix, name })}
            </p>
          </GuideStep>
          <div className='flex justify-end border-t pt-4'>
            <Button
              variant='outline'
              render={<Link to='..' relative='path' />}
              nativeButton={false}
            >
              {t('sso.back')}
            </Button>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
