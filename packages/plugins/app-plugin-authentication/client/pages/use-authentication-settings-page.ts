import { useSearchParams } from 'react-router';
import { useAuthenticationSettings } from '../settings/data.js';

const TABS = ['methods', 'registration', 'password', 'session'] as const;

export type Tab = (typeof TABS)[number];

interface AuthenticationSettingsPageState {
  settings: ReturnType<typeof useAuthenticationSettings>;
  tab: Tab;
  select: (next: Tab) => void;
  /** Opens a tab and moves to one of its settings, by its `data-setting`, focusing its input. */
  open: (next: Tab, setting: string) => void;
  tabs: typeof TABS;
}

/** Loads effective authentication settings and keeps the current section in the URL. */
export function useAuthenticationSettingsPage(): AuthenticationSettingsPageState {
  const settings = useAuthenticationSettings();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = TABS.includes(requested as Tab)
    ? (requested as Tab)
    : 'methods';
  const select = (next: Tab): void =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === 'methods') copy.delete('tab');
        else copy.set('tab', next);
        return copy;
      },
      { replace: true },
    );

  const open = (next: Tab, setting: string): void => {
    select(next);
    // The tab renders after the address changes; a change the page refused (unsaved changes) leaves nothing to find.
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

  const tabs = TABS;
  return { settings, tab, select, open, tabs };
}
