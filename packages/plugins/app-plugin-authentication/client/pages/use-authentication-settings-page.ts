import { useSearchParams } from 'react-router';
import { useAuthenticationSettings } from '../settings/data.js';

const TABS = ['methods', 'registration', 'password', 'session'] as const;

export type Tab = (typeof TABS)[number];

interface AuthenticationSettingsPageState {
  settings: ReturnType<typeof useAuthenticationSettings>;
  tab: Tab;
  select: (next: Tab) => void;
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

  const tabs = TABS;
  return { settings, tab, select, tabs };
}
