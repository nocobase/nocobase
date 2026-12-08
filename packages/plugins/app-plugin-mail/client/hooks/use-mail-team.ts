import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import { MAIL_ACCESS } from '../../shared/access.js';
import { parseMailParticipant } from '../../shared/participant.js';
import {
  mailErrorMessage,
  type MailManagementMessageAction,
  type MailMessageSummary,
  type MailTeamAccountView,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { useMailLogPage, type MailLogPage } from './use-mail-log-page.js';

/** The filters, paged results, and actions for Team mail. */
export interface MailTeamState {
  readonly canProcess: boolean;
  readonly memberAccounts: readonly MailTeamAccountView[];
  readonly members: readonly (readonly [string, string])[];
  readonly accountId: string;
  readonly userId: string;
  readonly setUserId: (id: string) => void;
  readonly setAccountId: (id: string) => void;
  readonly participantInput: string;
  readonly setParticipantInput: (participant: string) => void;
  readonly queryInput: string;
  readonly setQueryInput: (query: string) => void;
  readonly busy: boolean;
  readonly selected: ReadonlySet<string>;
  readonly apply: (action: MailManagementMessageAction) => void;
  readonly error?: string;
  readonly messages: MailLogPage<MailMessageSummary>;
  readonly notice?: string;
  readonly allSelected: boolean;
  readonly setSelected: Dispatch<SetStateAction<ReadonlySet<string>>>;
  readonly key: (message: MailMessageSummary) => string;
  readonly accountById: ReadonlyMap<string, MailTeamAccountView>;
  readonly open?: MailMessageSummary;
  readonly setOpen: (message: MailMessageSummary | undefined) => void;
}

/** Loads Team mail and manages its search, selection, and permitted batch actions. */
export function useMailTeam(
  t: ReturnType<typeof useTranslation>['t'],
  initialQuery: string = '',
): MailTeamState {
  const mail = useMailClient();
  const { can: canProcess } = useCan(MAIL_ACCESS.teamProcess);
  const [accounts, setAccounts] = useState<readonly MailTeamAccountView[]>([]);
  const [userId, setUserId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [participantInput, setParticipantInput] = useState('');
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [filters, setFilters] = useState(() => ({
    participant: '',
    q: initialQuery.trim(),
  }));
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();
  const [open, setOpen] = useState<MailMessageSummary>();

  useEffect(() => {
    let active = true;
    void mail.listManagementAccounts().then(
      (next) => {
        if (active) setAccounts(next);
      },
      (cause: unknown) => {
        if (active)
          setError(
            mailErrorMessage(
              cause,
              t('errors.requestFailed', {
                defaultValue: 'Mail request failed.',
              }),
            ),
          );
      },
    );
    return () => {
      active = false;
    };
  }, [mail, t]);

  // Typed filters apply after a pause, and an incomplete address or domain is not sent.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const participant = participantInput.trim();
      if (participant && !parseMailParticipant(participant)) return;
      setFilters({ participant, q: queryInput.trim() });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [participantInput, queryInput]);

  const members = useMemo(() => {
    const names = new Map<string, string>();
    for (const account of accounts)
      names.set(account.userId, account.ownerName ?? account.userId);
    return [...names].sort((left, right) => left[1].localeCompare(right[1]));
  }, [accounts]);
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  );
  const load = useCallback(
    (page: number, pageSize: number) =>
      mail.listManagedMessages({
        page,
        pageSize,
        ...(userId ? { userId } : {}),
        ...(accountId ? { accountId } : {}),
        ...(filters.participant ? { participant: filters.participant } : {}),
        ...(filters.q ? { q: filters.q } : {}),
      }),
    [accountId, filters, mail, userId],
  );
  const messages = useMailLogPage(load);
  const key = (message: MailMessageSummary) =>
    `${message.accountId}\n${message.id}`;
  const allSelected =
    messages.items.length > 0 &&
    messages.items.every((message) => selected.has(key(message)));

  const apply = (action: MailManagementMessageAction): void => {
    if (!canProcess) return;
    const items = messages.items
      .filter((message) => selected.has(key(message)))
      .map((message) => ({
        accountId: message.accountId,
        messageId: message.id,
      }));
    if (items.length === 0) return;
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    void mail
      .manageMessages({ action, items })
      .then((result) => {
        setSelected(new Set());
        setNotice(
          t('pages.team.applied', {
            succeeded: result.succeeded,
            failed: result.failed,
            defaultValue: '{{succeeded}} updated, {{failed}} failed.',
          }),
        );
        messages.reload();
      })
      .catch((cause: unknown) =>
        setError(
          mailErrorMessage(
            cause,
            t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
          ),
        ),
      )
      .finally(() => setBusy(false));
  };

  const memberAccounts = userId
    ? accounts.filter((account) => account.userId === userId)
    : accounts;

  return {
    canProcess,
    memberAccounts,
    members,
    accountId,
    userId,
    setUserId,
    setAccountId,
    participantInput,
    setParticipantInput,
    queryInput,
    setQueryInput,
    busy,
    selected,
    apply,
    error,
    messages,
    notice,
    allSelected,
    setSelected,
    key,
    accountById,
    open,
    setOpen,
  };
}
