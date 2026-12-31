import { I18nRuntime } from '@nocobase/i18n';
import { I18nProvider } from '@nocobase/i18n/client';
import locales from '../../client/locales/index.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MailOwnSubmissionsTable } from '../../client/components/mail-log-tables.js';
import type { MailSubmissionLogView } from '../../client/mail-client.js';

function submission(
  id: string,
  values: Partial<MailSubmissionLogView> = {},
): MailSubmissionLogView {
  return {
    id,
    accountId: 'account-1',
    status: 'accepted',
    subject: `Subject ${id}`,
    recipients: [{ address: `${id}@example.com` }],
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:00:00.000Z',
    ...values,
  } as MailSubmissionLogView;
}

describe('own submissions table', () => {
  it('shows single and scheduled sends as rows and a bulk send as one row that opens to its recipients', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      locales: ['en-US'],
      applicationNamespace: '@test/activity',
    });
    runtime.registerNamespace(MAIL_PLUGIN_NS, locales);
    await runtime.init('en-US');
    const retry = vi.fn();
    render(
      <I18nProvider runtime={runtime}>
        <MailOwnSubmissionsTable
          accountLabel={() => 'me@example.com'}
          actions={{ onRetry: retry }}
          loading={false}
          submissions={[
            submission('single', {
              error: {
                code: 'SMTP_RECIPIENTS_REJECTED',
                category: 'recipient',
                retryable: false,
                recipients: {
                  accepted: ['single@example.com'],
                  rejected: ['missing@example.test'],
                },
              },
            }),
            submission('later', {
              status: 'pending',
              scheduledAt: '2099-01-01T00:00:00.000Z',
            }),
            ...['a', 'b', 'c'].map((id, index) =>
              submission(`bulk-${id}`, {
                bulk: true,
                batchId: 'batch-1',
                subject: 'Newsletter',
                status: index === 2 ? 'failed' : 'accepted',
                canRetry: index === 2,
              }),
            ),
          ]}
        />
      </I18nProvider>,
    );
    // The table; a phone shows the same rows as cards.
    const rows = () => [
      ...document.querySelectorAll<HTMLElement>(
        '[data-slot="mail-submission-row"]',
      ),
    ];
    expect(rows()).toHaveLength(3);
    expect(rows()[0].textContent).toContain('missing@example.test');
    expect(
      within(rows()[0]).queryByRole('button', { name: 'Retry' }),
    ).toBeNull();
    expect(within(rows()[1]).getByText('Scheduled')).toBeTruthy();
    const batch = rows()[2];
    expect(within(batch).getByText('Newsletter')).toBeTruthy();
    expect(within(batch).getByText('3 (bulk)')).toBeTruthy();
    fireEvent.click(
      within(batch).getByRole('button', { name: 'Show recipients' }),
    );
    expect(rows()).toHaveLength(6);
    const failed = rows()[5];
    expect(within(failed).getByText('bulk-c@example.com')).toBeTruthy();
    fireEvent.click(within(failed).getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'bulk-c' }),
    );
  });
});
