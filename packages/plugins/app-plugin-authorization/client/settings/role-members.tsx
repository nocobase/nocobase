import { ApiClientError, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, SearchCheckIcon } from 'lucide-react';
import { Link } from 'react-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Input } from '#components/ui/input';
import type {
  LocalizedText,
  PermissionSetAssignment,
  SubjectOption,
} from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import { ConfirmAction, SettingsError, SettingsLoading } from './shared.js';

/** The surface whose subject directory the members tab reads. */
const SURFACE = 'permissionSets';
const PAGE_SIZE = 20;

export interface RoleMemberType {
  readonly type: string;
  readonly title: LocalizedText;
  /** Only a type with a directory can be listed and added here. */
  readonly directory: boolean;
}

interface Member {
  readonly assignment: PermissionSetAssignment;
  readonly title: string;
  readonly description?: string;
}

const subjectKey = (subject: { type: string; id: string }): string =>
  `${subject.type}:${subject.id}`;

/**
 * Who holds a role. Adding and removing a member takes effect at once, apart from the role's unsaved permission
 * changes, as the review before saving says.
 */
export function RoleMembers({
  permissionSet,
  types,
  editable,
  checkHref,
  onCount,
  onAssignments,
  initialAssignments,
}: {
  readonly permissionSet: string;
  readonly types: readonly RoleMemberType[];
  /** The person may assign and revoke this role. */
  readonly editable: boolean;
  /**
   * Where a user's permissions are checked, such as Permission check with the user picked. Give it only to a person
   * who may open Permission check, so nobody follows a link to a page that refuses them.
   */
  readonly checkHref?: ((userId: string) => string) | undefined;
  /** Told how many members hold the role whenever the list loads. */
  readonly onCount?: ((count: number) => void) | undefined;
  /**
   * Told the assignments each time the list reads them, after adding or removing a member too, so a host keeping them
   * for the count and the next first load always holds the latest list.
   */
  readonly onAssignments?:
    ((assignments: readonly PermissionSetAssignment[]) => void) | undefined;
  /** The latest assignments the host holds, used for the first load instead of reading them again. */
  readonly initialAssignments?: readonly PermissionSetAssignment[] | undefined;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  const authz = useAuthorizationClient();
  const toaster = useToaster();
  const text = useCallback(
    (value: LocalizedText | undefined): string =>
      value === undefined
        ? ''
        : typeof value === 'string'
          ? value
          : t(value.key, {
              ns: value.ns,
              defaultValue: value.defaultValue ?? value.key,
            }),
    [t],
  );
  const [members, setMembers] = useState<readonly Member[]>();
  // Read once, for the first load only: later loads always ask again.
  const initialRef = useRef(initialAssignments);
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const [removing, setRemoving] = useState<string>();
  const [adding, setAdding] = useState(false);
  const typeTitle = useCallback(
    (type: string): string => {
      const found = types.find((candidate) => candidate.type === type);
      return found ? text(found.title) : type;
    },
    [types, text],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const initial = initialRef.current;
        const assignments =
          attempt === 0 && initial
            ? initial
            : await authz.listAssignments(permissionSet);
        if (active && assignments !== initial) onAssignments?.(assignments);
        const byType = new Map<string, string[]>();
        for (const assignment of assignments) {
          const ids = byType.get(assignment.subject.type) ?? [];
          ids.push(assignment.subject.id);
          byType.set(assignment.subject.type, ids);
        }
        // A title that cannot be resolved falls back to the subject's id, so the member stays removable.
        const titles = new Map<string, SubjectOption>();
        await Promise.all(
          [...byType].map(async ([type, ids]) => {
            if (!types.some((item) => item.type === type && item.directory))
              return;
            for (let start = 0; start < ids.length; start += 100) {
              const found = await authz
                .resolveSubjects(SURFACE, type, ids.slice(start, start + 100))
                .catch(() => []);
              for (const option of found)
                titles.set(subjectKey({ type, id: option.id }), option);
            }
          }),
        );
        if (!active) return;
        setError(undefined);
        setMembers(
          assignments.map((assignment) => {
            const option = titles.get(subjectKey(assignment.subject));
            return {
              assignment,
              title: option ? text(option.title) : assignment.subject.id,
              ...(option?.description === undefined
                ? {}
                : { description: text(option.description) }),
            };
          }),
        );
      } catch (next) {
        if (active) setError(next);
      }
    })();
    return () => {
      active = false;
    };
  }, [authz, permissionSet, types, text, attempt, onAssignments]);

  const reload = (): void => setAttempt((value) => value + 1);

  // Removing a member takes effect at once, so it is confirmed first.
  const [confirming, setConfirming] = useState<Member>();
  const remove = async (member: Member): Promise<void> => {
    setRemoving(member.assignment.id);
    try {
      await authz.revoke(permissionSet, member.assignment.id);
      toaster.show({
        type: 'success',
        title: t('settings.members.removed', { name: member.title }),
      });
      setConfirming(undefined);
      reload();
    } catch (next) {
      setConfirming(undefined);
      toaster.show({
        type: 'error',
        title: t(
          next instanceof ApiClientError && next.reason === 'LAST_ASSIGNMENT'
            ? 'settings.members.keepOne'
            : 'settings.failed',
        ),
      });
    } finally {
      setRemoving(undefined);
    }
  };

  const assigned = useMemo(
    () =>
      new Set(
        (members ?? []).map((member) => subjectKey(member.assignment.subject)),
      ),
    [members],
  );
  useEffect(() => {
    if (members) onCount?.(members.length);
  }, [members, onCount]);
  const directories = types.filter((type) => type.directory);
  // The type tells members apart only when they are of more than one kind, such as users and teams.
  const showType =
    new Set((members ?? []).map((member) => member.assignment.subject.type))
      .size > 1;
  const actionsOf = (member: Member): ReactElement | null =>
    (checkHref && member.assignment.subject.type === 'user') || editable ? (
      <div className='flex shrink-0 flex-wrap items-center gap-2'>
        {checkHref && member.assignment.subject.type === 'user' && (
          <Link
            to={checkHref(member.assignment.subject.id)}
            className='inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-2.5 text-sm font-medium shadow-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4'
          >
            <SearchCheckIcon aria-hidden />
            {t('settings.members.checkPermissions')}
          </Link>
        )}
        {editable && (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='text-destructive hover:text-destructive'
            disabled={removing !== undefined}
            aria-label={t('settings.members.removeMember', {
              name: member.title,
            })}
            onClick={() => setConfirming(member)}
          >
            {t('settings.members.remove')}
          </Button>
        )}
      </div>
    ) : null;

  if (error) return <SettingsError error={error} retry={reload} />;
  if (!members) return <SettingsLoading />;
  return (
    <div className='flex flex-col gap-3' data-slot='role-members'>
      <div
        data-slot='role-members-banner'
        className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm'
      >
        <p className='min-w-0 flex-1 basis-60'>
          <span className='font-medium'>
            {t('settings.members.immediateTitle')}
          </span>{' '}
          <span className='text-muted-foreground'>
            {t('settings.members.immediate')}
          </span>
        </p>
        {editable && directories.length > 0 && (
          <Button type='button' size='sm' onClick={() => setAdding(true)}>
            <PlusIcon />
            {t('settings.members.add')}
          </Button>
        )}
      </div>
      <div className='min-w-0 overflow-hidden rounded-lg border'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground'>
          <span>{t('settings.members.assigned')}</span>
          <span className='tabular-nums'>
            {t('settings.members.description', { count: members.length })}
          </span>
        </div>
        {members.length === 0 ? (
          <p className='p-6 text-center text-sm text-muted-foreground'>
            {t('settings.members.empty')}
          </p>
        ) : (
          <ul className='divide-y' data-slot='role-member-list'>
            {members.map((member) => (
              <li
                key={member.assignment.id}
                aria-label={member.title}
                data-slot='role-member'
                className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5'
              >
                <span
                  aria-hidden
                  className='flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground'
                >
                  {member.title.slice(0, 1).toLocaleUpperCase()}
                </span>
                <div className='min-w-0 flex-1 basis-40'>
                  <div className='flex min-w-0 flex-wrap items-baseline gap-x-2'>
                    <span className='font-medium break-words'>
                      {member.title}
                    </span>
                    {member.description && (
                      <span className='text-xs break-all text-muted-foreground'>
                        {member.description}
                      </span>
                    )}
                  </div>
                  {showType && (
                    <div className='text-xs text-muted-foreground'>
                      {typeTitle(member.assignment.subject.type)}
                    </div>
                  )}
                </div>
                {actionsOf(member)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {adding && (
        <AddMembers
          permissionSet={permissionSet}
          types={directories}
          assigned={assigned}
          text={text}
          onClose={() => setAdding(false)}
          onAdded={reload}
        />
      )}
      <ConfirmAction
        open={confirming !== undefined}
        title={t('settings.members.removeTitle', {
          name: confirming?.title ?? '',
        })}
        description={t('settings.members.removeHint')}
        confirmLabel={t('settings.members.remove')}
        busy={removing !== undefined}
        onCancel={() => setConfirming(undefined)}
        onConfirm={() => confirming && void remove(confirming)}
      />
    </div>
  );
}

function AddMembers({
  permissionSet,
  types,
  assigned,
  text,
  onClose,
  onAdded,
}: {
  readonly permissionSet: string;
  readonly types: readonly RoleMemberType[];
  readonly assigned: ReadonlySet<string>;
  readonly text: (value: LocalizedText | undefined) => string;
  readonly onClose: () => void;
  readonly onAdded: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  const authz = useAuthorizationClient();
  const toaster = useToaster();
  const [type, setType] = useState(types[0]?.type ?? '');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{
    readonly key: string;
    readonly items: readonly SubjectOption[];
    readonly total: number;
  }>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState<string>();
  const [added, setAdded] = useState<ReadonlySet<string>>(() => new Set());
  const search = query.trim();
  const key = `${type}\n${search}`;

  useEffect(() => {
    if (!type) return;
    let active = true;
    // Searching waits for a pause in typing, so each keystroke does not send a request.
    const timer = setTimeout(() => {
      authz
        .listSubjects(SURFACE, type, {
          ...(search ? { search } : {}),
          page: 1,
          pageSize: PAGE_SIZE,
        })
        .then(
          (page) => {
            if (!active) return;
            setError(undefined);
            setResult({ key, ...page });
          },
          (next: unknown) => {
            if (active) setError(next);
          },
        );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [authz, type, search, key]);

  const add = async (option: SubjectOption): Promise<void> => {
    const subject = { type, id: option.id };
    setBusy(subjectKey(subject));
    try {
      await authz.assign(permissionSet, { subject });
      setAdded((current) => new Set([...current, subjectKey(subject)]));
      toaster.show({
        type: 'success',
        title: t('settings.members.added', { name: text(option.title) }),
      });
      onAdded();
    } catch (next) {
      setError(next);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{t('settings.members.addTitle')}</DialogTitle>
          <DialogDescription>
            {t('settings.members.addDescription')}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-col gap-3'>
          {types.length > 1 && (
            <div
              role='group'
              aria-label={t('settings.members.type')}
              className='flex flex-wrap gap-1'
            >
              {types.map((item) => (
                <Button
                  key={item.type}
                  type='button'
                  size='sm'
                  variant={item.type === type ? 'secondary' : 'ghost'}
                  aria-pressed={item.type === type}
                  onClick={() => setType(item.type)}
                >
                  {text(item.title)}
                </Button>
              ))}
            </div>
          )}
          <Input
            type='search'
            autoFocus
            value={query}
            placeholder={t('settings.members.search')}
            aria-label={t('settings.members.search')}
            onChange={(event) => setQuery(event.target.value)}
          />
          <SettingsError error={error} />
          {!result || result.key !== key ? (
            error ? null : (
              <SettingsLoading />
            )
          ) : result.items.length === 0 ? (
            <p className='py-6 text-center text-sm text-muted-foreground'>
              {t('settings.members.noMatches')}
            </p>
          ) : (
            <ul className='max-h-80 divide-y overflow-y-auto rounded-lg border'>
              {result.items.map((option) => {
                const id = subjectKey({ type, id: option.id });
                const member = assigned.has(id) || added.has(id);
                return (
                  <li
                    key={option.id}
                    className='flex items-center justify-between gap-3 px-3 py-2'
                  >
                    <div className='min-w-0'>
                      <div className='truncate text-sm font-medium'>
                        {text(option.title)}
                      </div>
                      {option.description !== undefined && (
                        <div className='truncate text-xs text-muted-foreground'>
                          {text(option.description)}
                        </div>
                      )}
                    </div>
                    {member ? (
                      <span className='shrink-0 text-xs text-muted-foreground'>
                        {t('settings.members.alreadyMember')}
                      </span>
                    ) : (
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={busy !== undefined}
                        aria-label={t('settings.members.addMember', {
                          name: text(option.title),
                        })}
                        onClick={() => void add(option)}
                      >
                        {t('settings.members.addOne')}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {result &&
            result.key === key &&
            result.total > result.items.length && (
              <p className='text-xs text-muted-foreground'>
                {t('settings.members.more', {
                  shown: result.items.length,
                  total: result.total,
                })}
              </p>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
