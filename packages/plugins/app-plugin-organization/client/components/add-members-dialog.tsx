/**
 * Chooses people to add to a department. It opens on everyone with their current primary department, read
 * through the organization's own list of people, so the page's `organization:read` with
 * `organization:manage` is enough and no read access to users is needed. The first 50 people show; with more, a hint suggests searching by name, username or email.
 * People already in the department are disabled and marked. Chosen people show as chips, and below the list each one
 * says what adding does: someone without a department gets it as primary, anyone else keeps their primary department.
 * Enter in the search box never submits. The server still skips anyone already there.
 */
import { SearchIcon, XIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';

import {
  useLoad,
  useOrganizationApi,
  type MemberView,
  type OrganizationSearch,
} from '../lib/api.js';
import { useErrorMessage, useOrganizationTranslation } from '../lib/i18n.js';
import { ChangePreview } from './change-preview.js';
import { ErrorAlert } from './dialogs.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from './ui/input-group.js';
import { Spinner } from './ui/spinner.js';

/**
 * A chosen person as `onSubmit` receives them: the account's fields at the top level with their current departments,
 * the shape this dialog has always handed to application-owned pages.
 */
export type SearchedPerson = OrganizationSearch['users'][number];

/** The dialog lists at most this many people; searching narrows the rest. */
const LIMIT = 50;

export interface AddMembersDialogProps {
  readonly open: boolean;
  readonly departmentId: string;
  readonly departmentName: string;
  /** The department's path from the root, shown under the title. */
  readonly departmentPath?: readonly string[];
  readonly onSubmit: (users: readonly SearchedPerson[]) => Promise<void>;
  readonly onClose: () => void;
  /** Where focus goes once the dialog closes; by default the element focused when it opened. */
  readonly finalFocus?: RefObject<HTMLElement | null>;
}

export function AddMembersDialog({
  open,
  departmentId,
  departmentName,
  departmentPath,
  onSubmit,
  onClose,
  finalFocus,
}: AddMembersDialogProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  const message = useErrorMessage();
  const id = useId();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<readonly MemberView[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [opened, setOpened] = useState(open);
  if (open !== opened) {
    setOpened(open);
    if (open) {
      setQuery('');
      setSearch('');
      setChosen([]);
      setError(undefined);
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const results = useLoad(
    () =>
      api.allMembers({
        ...(search ? { q: search } : {}),
        page: 1,
        pageSize: LIMIT,
      }),
    `people:${search}`,
    { enabled: open },
  );
  const people = results.data?.data;
  const total = results.data?.meta.total ?? 0;
  const chosenIds = new Set(chosen.map((member) => member.user.id));
  const toggle = (member: MemberView) =>
    setChosen((current) =>
      current.some((row) => row.user.id === member.user.id)
        ? current.filter((row) => row.user.id !== member.user.id)
        : [...current, member],
    );
  const submit = async () => {
    if (!chosen.length || pending) return;
    setPending(true);
    setError(undefined);
    try {
      await onSubmit(
        chosen.map(({ user, departments }) => ({ ...user, departments })),
      );
      onClose();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
    >
      <DialogContent className='sm:max-w-xl' finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>
            {t('members.addTitle', { name: departmentName })}
          </DialogTitle>
          <DialogDescription>
            {departmentPath?.length
              ? departmentPath.join(' / ')
              : t('members.addDescription', { name: departmentName })}
          </DialogDescription>
        </DialogHeader>
        <div className='grid min-w-0 gap-3'>
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type='search'
              autoFocus
              value={query}
              placeholder={t('members.searchPeople')}
              aria-label={t('members.searchPeople')}
              aria-controls={`${id}-results`}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.preventDefault();
              }}
            />
          </InputGroup>
          {chosen.length ? (
            <ul
              aria-label={t('members.chosen')}
              className='flex flex-wrap gap-1.5'
            >
              {chosen.map((member) => (
                <li key={member.user.id}>
                  <Badge variant='secondary' className='gap-1 pr-1'>
                    {member.user.nickname}
                    <Button
                      variant='ghost'
                      size='icon-xs'
                      className='size-4 opacity-70 hover:opacity-100'
                      aria-label={t('members.unchoose', {
                        name: member.user.nickname,
                      })}
                      onClick={() => toggle(member)}
                    >
                      <XIcon className='size-3' />
                    </Button>
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
          <div
            id={`${id}-results`}
            className='max-h-72 min-h-32 overflow-y-auto rounded-lg border'
          >
            {results.error && !results.data ? (
              <div className='p-3'>
                <ErrorAlert message={message(results.error)} />
              </div>
            ) : !people ? (
              <div className='flex justify-center p-6'>
                <Spinner />
              </div>
            ) : people.length === 0 ? (
              <p className='p-6 text-center text-sm text-muted-foreground'>
                {t('members.noPeople')}
              </p>
            ) : (
              <ul aria-label={t('members.people')} className='divide-y'>
                {people.map((member) => {
                  const inside = member.departments.some(
                    (row) => row.id === departmentId,
                  );
                  const main = member.departments.find((row) => row.isMain);
                  return (
                    <li key={member.user.id}>
                      <label
                        className={
                          inside
                            ? 'flex min-h-11 cursor-not-allowed items-center gap-3 px-3 py-2 opacity-60'
                            : 'flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/60'
                        }
                      >
                        <Checkbox
                          checked={inside || chosenIds.has(member.user.id)}
                          disabled={inside}
                          onCheckedChange={() => toggle(member)}
                        />
                        <span className='min-w-0 flex-1'>
                          <span className='block truncate text-sm font-medium'>
                            {member.user.nickname}
                          </span>
                          <span className='block truncate text-xs text-muted-foreground'>
                            {member.user.username ?? member.user.email}
                          </span>
                        </span>
                        {inside ? (
                          <Badge variant='outline' className='shrink-0'>
                            {t('members.alreadyMember')}
                          </Badge>
                        ) : (
                          <span className='max-w-[45%] shrink-0 truncate text-right text-xs text-muted-foreground'>
                            {main
                              ? main.path.join(' / ')
                              : t('members.unassigned')}
                          </span>
                        )}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {total > LIMIT ? (
            <p className='text-xs text-muted-foreground'>
              {t('members.moreHint', { count: LIMIT, total })}
            </p>
          ) : null}
          <ChangePreview
            changes={chosen.map((member) =>
              t(
                member.departments.length
                  ? 'members.joinsOther'
                  : 'members.joinsMain',
                { name: member.user.nickname },
              ),
            )}
          />
          {error ? <ErrorAlert message={error} /> : null}
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={pending} onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!chosen.length || pending}
            onClick={() => void submit()}
          >
            {pending ? <Spinner /> : null}
            {t('members.addSubmit', { count: chosen.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
