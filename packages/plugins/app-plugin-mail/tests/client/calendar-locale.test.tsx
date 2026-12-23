import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { expect, it } from 'vitest';

import { MailScheduleField } from '../../client/components/mail-schedule-field.js';
import { MailSyncPolicyFields } from '../../client/components/mail-sync-policy-fields.js';
import locales from '../../client/locales/index.js';
import { mailCalendarLocale } from '../../client/lib/mail-calendar-locale.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';

it('translates an exported date field in every language without remounting', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { [MAIL_PLUGIN_NS]: locales },
  });
  render(
    <TestI18nProvider runtime={runtime}>
      <MailSyncPolicyFields
        value={{ receivedAfter: '' }}
        labels={{ receivedAfter: 'Received after' }}
        onChange={() => {}}
      />
    </TestI18nProvider>,
  );
  for (const language of Object.keys(locales)) {
    await act(() => runtime.changeLanguage(language));
    const { default: copy } = await locales[language]();
    expect(
      screen.getByRole('button', { name: 'Received after' }),
    ).toHaveTextContent(copy.settings.initialSync.pickDate);
    expect(language).toMatch(
      new RegExp(`^${mailCalendarLocale(language).code.slice(0, 2)}-`),
    );
  }
});

it.each([
  [
    'send time',
    () => <MailScheduleField label='Date' onChange={() => {}} value='' />,
  ],
  [
    'first synchronization date',
    () => (
      <MailSyncPolicyFields
        labels={{ receivedAfter: 'Date' }}
        onChange={() => {}}
        value={{ receivedAfter: '' }}
      />
    ),
  ],
])(
  'keeps the open calendar of the %s through a render of the form around it',
  async (_name, renderField) => {
    const user = userEvent.setup();
    const runtime = await createTestI18nRuntime({
      namespaces: { [MAIL_PLUGIN_NS]: locales },
    });
    // A new element each time, as from an autosave that renders the whole form again.
    const form = (status: string): ReactElement => (
      <TestI18nProvider runtime={runtime}>
        <p>{status}</p>
        {renderField()}
      </TestI18nProvider>
    );
    const view = render(form('Unsaved changes'));
    await user.click(screen.getByRole('button', { name: /^Date/ }));
    const grid = await screen.findByRole('grid');
    const shownMonth = grid.getAttribute('aria-label');
    const next = screen.getByRole('button', { name: /next month/i });

    await user.pointer({ target: next, keys: '[MouseLeft>]' });
    view.rerender(form('Saving…'));
    await user.pointer({ target: next, keys: '[/MouseLeft]' });
    expect(grid).toBeInTheDocument();
    expect(next).toHaveFocus();
    expect(grid.getAttribute('aria-label')).not.toBe(shownMonth);

    const nextMonth = grid.getAttribute('aria-label');
    view.rerender(form('Draft saved'));
    expect(screen.getByRole('grid', { name: nextMonth! })).toBe(grid);
    expect(next).toHaveFocus();
  },
);
