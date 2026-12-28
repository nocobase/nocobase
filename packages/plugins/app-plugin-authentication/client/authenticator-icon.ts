import type { ComponentType } from 'react';

import type { ClientAuthenticatorTypeRegistry } from './authenticators.js';
import {
  GitHubIcon,
  GoogleIcon,
  MicrosoftIcon,
  AppleIcon,
  GitLabIcon,
  DiscordIcon,
  SlackIcon,
  WeChatIcon,
  LineIcon,
  OidcIcon,
  type ProviderIconProps,
} from './provider-icons.js';

/** The marks of the providers `type: social` takes, by provider id. */
const SOCIAL_ICONS: Readonly<Record<string, ComponentType<ProviderIconProps>>> =
  {
    github: GitHubIcon,
    google: GoogleIcon,
    microsoft: MicrosoftIcon,
    apple: AppleIcon,
    gitlab: GitLabIcon,
    discord: DiscordIcon,
    slack: SlackIcon,
    wechat: WeChatIcon,
    line: LineIcon,
  };

/**
 * The icon of a way to sign in: the one its type registered through `clientAuthenticatorTypesToken`, else the mark of
 * the social provider or the generic one of OpenID Connect; `undefined` for anything else.
 */
export function authenticatorIcon(
  types: Pick<ClientAuthenticatorTypeRegistry, 'get'>,
  type: string,
  provider?: string,
): ComponentType<ProviderIconProps> | undefined {
  const registered = types.get(type)?.icon;
  if (registered) return registered;
  if (type === 'oidc') return OidcIcon;
  return type === 'social' &&
    provider !== undefined &&
    Object.hasOwn(SOCIAL_ICONS, provider)
    ? SOCIAL_ICONS[provider]
    : undefined;
}
