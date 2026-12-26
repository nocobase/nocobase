import { useService } from '@nocobase/app-client';

import type { SignInMethodText } from '../../shared/settings.js';
import type { AuthenticatorPlaceholder } from '../authenticators.js';
import type { AuthenticatorListMeta } from '../settings/authenticators.js';
import { authenticatorPlaceholdersToken } from '../tokens.js';
import type { useAuthenticationTranslation } from './i18n.js';

type Translate = ReturnType<typeof useAuthenticationTranslation>['t'];

/** A text a type or a method brings, in the reader's language. */
export function translated(
  t: Translate,
  text: SignInMethodText | string | undefined,
): string {
  return typeof text === 'object'
    ? t(text.key, { ns: text.ns, defaultValue: text.defaultValue })
    : (text ?? '');
}

/** The types that can be added now, and those that could be once somebody activates them. */
export function useCreateChoices(meta: AuthenticatorListMeta | undefined): {
  readonly types: AuthenticatorListMeta['authenticatorTypes'];
  readonly placeholders: readonly AuthenticatorPlaceholder[];
} {
  const placeholders = useService(authenticatorPlaceholdersToken).list();
  const known = meta?.authenticatorTypes ?? [];
  const running = new Set(known.map(({ type }) => type));
  return {
    types: known.filter(({ addable }) => addable),
    placeholders: placeholders.filter(({ type }) => !running.has(type)),
  };
}
