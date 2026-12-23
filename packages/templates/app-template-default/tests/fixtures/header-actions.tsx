import type { AppClientRegisteredHeaderAction } from '@nocobase/app-client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { Bot, FlaskConical, Inbox, Settings } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import { Button } from '../../client/components/ui/button';
import { HeaderActionBar } from '../../client/layouts/components/header-actions';
import { LayoutHeader } from '../../client/layouts/components/layout-header';
import enUS from '../../client/locales/en-US';
import '../../client/styles.css';

// The header's buttons in the real stylesheet: ordinary ones, the inbox wrapped by a tooltip as plugins do, and
// one beside the account menu. `?current` marks the inbox as the current page and `?dark` uses the dark colors. No
// backend or authentication is needed for this fixture.
const params = new URLSearchParams(location.search);
document.documentElement.classList.toggle('dark', params.has('dark'));
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/header-fixture', resources: enUS },
  strict: false,
});

const look = 'size-10 rounded-xl border-border bg-background/60';

function InboxButton() {
  const [open, setOpen] = useState(false);
  return (
    <Button
      variant='outline'
      size='icon'
      data-slot='tooltip-trigger'
      className={look}
      aria-label='Inbox'
      aria-expanded={open}
      aria-current={params.has('current') ? 'page' : undefined}
      onClick={() => setOpen(!open)}
    >
      <Inbox />
    </Button>
  );
}

const action = (
  name: string,
  component: ComponentType,
  rest: Partial<AppClientRegisteredHeaderAction> = {},
): AppClientRegisteredHeaderAction => ({
  name,
  order: 0,
  auth: 'required',
  packageName: 'fixture',
  source: 'application',
  component,
  ...rest,
});

const icon = (label: string, Icon: ComponentType) =>
  function IconButton() {
    return (
      <Button variant='outline' size='icon' className={look} aria-label={label}>
        <Icon />
      </Button>
    );
  };

createRoot(document.getElementById('root')!).render(
  <TestI18nProvider runtime={runtime}>
    <LayoutHeader className='justify-between gap-2'>
      <span className='min-w-0 truncate'>Page</span>
      <HeaderActionBar
        actions={[
          action('inbox', InboxButton, { badge: () => ({ count: 120 }) }),
          action('assistant', icon('Assistant', Bot)),
          action('settings', icon('Settings', Settings), {
            badge: () => ({ count: 120 }),
          }),
          action('demo', icon('Demo', FlaskConical), {
            placement: 'beforeAccount',
          }),
        ]}
      />
    </LayoutHeader>
  </TestI18nProvider>,
);
