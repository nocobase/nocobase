import type { Path } from 'react-router';
import { matchPath, useResolvedPath, useSearchParams } from 'react-router';

import { useAuthenticationSettings } from '../settings/data.js';
import { PASSWORD_SECTIONS, type PasswordSection } from './settings-form.js';

const TABS = ['authenticators', 'session'] as const;

export type Tab = (typeof TABS)[number];

/** The item that adds an authenticator, in place of one of the list. */
export const NEW_ITEM = 'new';
export const PASSWORD_ITEM = 'password';

/** What the page shows, which its address holds. */
export interface PagePlace {
  readonly tab: Tab;
  /** The chosen item of the Authenticators tab, by its key; the first one unless set. */
  readonly item?: string;
  /** The part of the password settings. */
  readonly section: PasswordSection;
}

/** The tabs the page had before, which addresses and links elsewhere may still name. */
const FORMER_TABS: Readonly<Record<string, PasswordSection | undefined>> = {
  registration: 'registration',
  password: 'rules',
};

export function placeOf(search: string | URLSearchParams): PagePlace {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') ?? '';
  const former = Object.hasOwn(FORMER_TABS, tab) ? FORMER_TABS[tab] : undefined;
  if (former)
    return { tab: 'authenticators', item: PASSWORD_ITEM, section: former };
  const section = params.get('section');
  return {
    tab: tab === 'session' ? 'session' : 'authenticators',
    ...(params.get('item') ? { item: params.get('item')! } : {}),
    section: PASSWORD_SECTIONS.find((name) => name === section) ?? 'rules',
  };
}

export interface AuthenticationSettingsPageState {
  settings: ReturnType<typeof useAuthenticationSettings>;
  tab: Tab;
  place: PagePlace;
  select: (next: Tab) => void;
  /** Shows an item of the Authenticators tab, or a part of one. */
  show: (item: string, section?: PasswordSection) => void;
  /** Goes to a place and moves to one of its settings, by its `data-setting`, focusing its input. */
  open: (place: Partial<PagePlace>, setting: string) => void;
  /** Whether a navigation stays on the chosen item, so its unsaved changes stay too. */
  staysOnItem: (destination: Partial<Path>) => boolean;
  tabs: typeof TABS;
}

/** Loads effective authentication settings and keeps what the page shows in the URL. */
export function useAuthenticationSettingsPage(): AuthenticationSettingsPageState {
  const settings = useAuthenticationSettings();
  const [params, setParams] = useSearchParams();
  const place = placeOf(params);
  const { pathname: page } = useResolvedPath('.');
  const go = (next: Partial<PagePlace>, replace = true): void =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        const set = (name: string, value: string | undefined): void => {
          if (value) copy.set(name, value);
          else copy.delete(name);
        };
        set('tab', next.tab === 'session' ? 'session' : undefined);
        set('item', next.item);
        set('section', next.section === 'rules' ? undefined : next.section);
        return copy;
      },
      { replace },
    );

  const open = (next: Partial<PagePlace>, setting: string): void => {
    go(next);
    // The place renders after the address changes; a change the page refused (unsaved changes) leaves nothing to find.
    let frames = 0;
    const seek = (): void => {
      const row = document.querySelector<HTMLElement>(
        `[data-setting="${CSS.escape(setting)}"]`,
      );
      if (!row) {
        frames += 1;
        if (frames < 30) requestAnimationFrame(seek);
        return;
      }
      row.scrollIntoView({ block: 'center' });
      row
        .querySelector<HTMLElement>('input, button, [role="switch"]')
        ?.focus({ preventScroll: true });
    };
    requestAnimationFrame(seek);
  };

  return {
    settings,
    tab: place.tab,
    place,
    select: (tab) => go({ tab }),
    show: (item, section) => go({ item, section }, section !== undefined),
    open,
    staysOnItem: ({ pathname = page, search = '' }) => {
      // Any other page leaves the item, whatever its query; the guides below this page only cover it.
      if (!matchPath({ path: page, end: false }, pathname)) return false;
      const next = placeOf(search);
      return (
        next.tab === place.tab &&
        (next.item ?? PASSWORD_ITEM) === (place.item ?? PASSWORD_ITEM)
      );
    },
    tabs: TABS,
  };
}
