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
import { MAIL_VIRTUAL_FOLDER_IDS } from '../../shared/mail.js';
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
  /** A participant that is neither a full address nor an @domain; it is not sent until corrected. */
  readonly participantInvalid: boolean;
  readonly queryInput: string;
  readonly setQueryInput: (query: string) => void;
  readonly readState: MailTeamReadState;
  readonly setReadState: (state: MailTeamReadState) => void;
  readonly starredOnly: boolean;
  readonly setStarredOnly: (starred: boolean) => void;
  readonly folder: MailTeamFolder;
  readonly setFolder: (folder: MailTeamFolder) => void;
  /** Whether any filter narrows the list. */
  readonly filtered: boolean;
  readonly resetFilters: () => void;
  readonly busy: boolean;
  readonly selected: ReadonlySet<string>;
  /** Applies an action to the selected messages; marking read and archiving wait for `confirm`. */
  readonly apply: (action: MailManagementMessageAction) => void;
  /** The action waiting for confirmation. */
  readonly pending?: MailManagementMessageAction;
  readonly confirm: () => void;
  readonly cancel: () => void;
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

export type MailTeamReadState = '' | 'unread' | 'read';
export type MailTeamFolder = '' | 'inbox' | 'sent';

/** Actions that change what members see in their own mailboxes, confirmed first. */
const CONFIRMED_ACTIONS: ReadonlySet<MailManagementMessageAction> = new Set([
  'markRead',
  'archive',
]);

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
  const [readState, setReadState] = useState<MailTeamReadState>('');
  const [starredOnly, setStarredOnly] = useState(false);
  const [folder, setFolder] = useState<MailTeamFolder>('');
  const [pending, setPending] = useState<MailManagementMessageAction>();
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

  // Typed filters apply after a pause. An incomplete address or domain is not sent: the participant filter stays as it
  // was until it is corrected, while the subject search still applies.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const typed = participantInput.trim();
      const valid = !typed || Boolean(parseMailParticipant(typed));
      const q = queryInput.trim();
      // Unchanged filters keep their object, so the list is neither fetched again nor its selection cleared.
      setFilters((current) => {
        const participant = valid ? typed : current.participant;
        return current.participant === participant && current.q === q
          ? current
          : { participant, q };
      });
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
        ...(readState ? { unread: readState === 'unread' } : {}),
        ...(starredOnly ? { starred: true } : {}),
        ...(folder ? { folderId: MAIL_VIRTUAL_FOLDER_IDS[folder] } : {}),
      }),
    [accountId, filters, folder, mail, readState, starredOnly, userId],
  );
  const messages = useMailLogPage(load);
  // A selection belongs to the list it was made on: new filters, another page or another page size clear it, so the
  // count and the confirmation never include messages no longer shown. Adjusted while rendering, like the paging itself.
  const shown = { load, page: messages.page, pageSize: messages.pageSize };
  const [selectionOf, setSelectionOf] = useState(shown);
  if (
    selectionOf.load !== shown.load ||
    selectionOf.page !== shown.page ||
    selectionOf.pageSize !== shown.pageSize
  ) {
    setSelectionOf(shown);
    setSelected(new Set());
    setPending(undefined);
  }
  const key = (message: MailMessageSummary) =>
    `${message.accountId}\n${message.id}`;
  const allSelected =
    messages.items.length > 0 &&
    messages.items.every((message) => selected.has(key(message)));

  const participantInvalid =
    participantInput.trim() !== '' &&
    !parseMailParticipant(participantInput.trim());
  const filtered = Boolean(
    userId ||
    accountId ||
    participantInput.trim() ||
    queryInput.trim() ||
    readState ||
    starredOnly ||
    folder,
  );
  const resetFilters = (): void => {
    setUserId('');
    setAccountId('');
    setParticipantInput('');
    setQueryInput('');
    setReadState('');
    setStarredOnly(false);
    setFolder('');
    setFilters({ participant: '', q: '' });
  };

  const apply = (action: MailManagementMessageAction): void => {
    if (!canProcess) return;
    if (CONFIRMED_ACTIONS.has(action) && pending !== action) {
      setPending(action);
      return;
    }
    setPending(undefined);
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
    participantInvalid,
    queryInput,
    setQueryInput,
    readState,
    setReadState,
    starredOnly,
    setStarredOnly,
    folder,
    setFolder,
    filtered,
    resetFilters,
    busy,
    selected,
    apply,
    pending,
    confirm: () => {
      if (pending) apply(pending);
    },
    cancel: () => setPending(undefined),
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
