/**
 * The body of the Departments page (`/settings/organization/departments`, or wherever the application mounted it): the
 * department tree with a name search on the left, the selected department's details on the right, with a link to its
 * members when the Members page is mounted and the viewer may open it. With `organization:manage`, departments are
 * created, renamed, dragged to a new parent and deleted; without it the page only reads. `?department=<id>` selects a
 * department. Positions never appear here.
 */
import { useToaster } from '@nocobase/app-client';
import { Building2Icon, PlusIcon, SearchIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';

import { DepartmentTree } from './department-tree.js';
import { ConfirmDialog, ErrorAlert, NameDialog } from './dialogs.js';
import { Panel, TwoPanes } from './panel.js';
import { Button } from './ui/button.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from './ui/input-group.js';
import { Skeleton } from './ui/skeleton.js';
import { useCanManage } from '../lib/access.js';
import {
  useLoad,
  useOrganizationApi,
  type DepartmentView,
} from '../lib/api.js';
import { useErrorMessage, useOrganizationTranslation } from '../lib/i18n.js';
import { useOrganizationPageLink } from '../lib/page-links.js';
import {
  buildTree,
  deleteBlock,
  departmentPath,
  filterTree,
  moveBlock,
  type DepartmentTree as Tree,
} from '../lib/tree.js';

type Dialog =
  | { readonly kind: 'createRoot' }
  | { readonly kind: 'create'; readonly parent: DepartmentView }
  | { readonly kind: 'rename'; readonly department: DepartmentView }
  | { readonly kind: 'delete'; readonly department: DepartmentView };

export function DepartmentsView(): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  const toaster = useToaster();
  const message = useErrorMessage();
  const canManage = useCanManage();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<Dialog>();
  const departments = useLoad(() => api.departments(), 'departments');
  const tree = useMemo(
    () => buildTree(departments.data ?? []),
    [departments.data],
  );
  const filtered = useMemo(() => filterTree(tree, query), [tree, query]);
  const requested = params.get('department');
  const selected =
    (requested ? tree.byId.get(requested) : undefined) ??
    tree.roots[0]?.department;

  const select = (id: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set('department', id);
        return next;
      },
      { replace: true },
    );

  const move = async (department: DepartmentView, parentId: string) => {
    try {
      await api.moveDepartment(department.id, parentId);
      toaster.show({
        type: 'success',
        title: t('toasts.moved', {
          name: department.name,
          parent: tree.byId.get(parentId)?.name ?? '',
        }),
      });
    } catch (error) {
      toaster.show({ type: 'error', title: message(error) });
    }
    departments.reload();
  };

  let content: ReactNode;
  if (departments.error && !departments.data) {
    content = (
      <div className='space-y-3'>
        <ErrorAlert message={message(departments.error)} />
        <Button variant='outline' onClick={departments.reload}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  } else if (!departments.data) {
    content = <TreeSkeleton />;
  } else if (tree.roots.length === 0) {
    content = (
      <Empty className='py-12'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <Building2Icon />
          </EmptyMedia>
          <EmptyTitle>{t('departments.empty.title')}</EmptyTitle>
          <EmptyDescription>
            {t(
              canManage
                ? 'departments.empty.description'
                : 'departments.empty.readOnly',
            )}
          </EmptyDescription>
        </EmptyHeader>
        {canManage ? (
          <EmptyContent>
            <Button onClick={() => setDialog({ kind: 'createRoot' })}>
              <PlusIcon />
              {t('actions.createRoot')}
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  } else {
    content = (
      <TwoPanes>
        <Panel title={t('tree.title')} labelledBy='department-tree-title'>
          <div className='space-y-3'>
            <InputGroup>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                type='search'
                value={query}
                placeholder={t('departments.search')}
                aria-label={t('departments.search')}
                onChange={(event) => setQuery(event.target.value)}
              />
            </InputGroup>
            {filtered.matches === 0 ? (
              <p className='py-6 text-center text-sm text-muted-foreground'>
                {t('search.noDepartments')}
              </p>
            ) : (
              <DepartmentTree
                label={t('tree.title')}
                roots={filtered.roots}
                {...(selected ? { selectedId: selected.id } : {})}
                onSelect={(department) => select(department.id)}
                {...(canManage
                  ? {
                      canMove: (id: string, parentId: string) =>
                        moveBlock(tree, id, parentId),
                      onMove: (department: DepartmentView, parentId: string) =>
                        void move(department, parentId),
                      onBlocked: (block) =>
                        toaster.show({
                          type: 'error',
                          title: t(`move.blocked.${block}`),
                        }),
                    }
                  : {})}
              />
            )}
          </div>
        </Panel>
        {selected ? (
          <DepartmentDetails
            key={selected.id}
            tree={tree}
            department={selected}
            canManage={canManage}
            onDialog={setDialog}
          />
        ) : null}
      </TwoPanes>
    );
  }

  const closeDialog = () => setDialog(undefined);
  return (
    <>
      {content}
      <NameDialog
        open={dialog?.kind === 'createRoot' || dialog?.kind === 'create'}
        title={t(
          dialog?.kind === 'create'
            ? 'departments.createChild'
            : 'actions.createRoot',
        )}
        {...(dialog?.kind === 'create'
          ? {
              description: t('departments.createChildDescription', {
                parent: dialog.parent.name,
              }),
            }
          : {})}
        submitLabel={t('actions.create')}
        onClose={closeDialog}
        onSubmit={async (name) => {
          const parentId = dialog?.kind === 'create' ? dialog.parent.id : null;
          const created = await api.createDepartment({ name, parentId });
          toaster.show({
            type: 'success',
            title: t('toasts.created', { name }),
          });
          departments.reload();
          select(created.id);
        }}
      />
      <NameDialog
        open={dialog?.kind === 'rename'}
        title={t('departments.rename')}
        initialName={dialog?.kind === 'rename' ? dialog.department.name : ''}
        submitLabel={t('actions.save')}
        onClose={closeDialog}
        onSubmit={async (name) => {
          if (dialog?.kind !== 'rename') return;
          await api.renameDepartment(dialog.department.id, name);
          toaster.show({
            type: 'success',
            title: t('toasts.renamed', { name }),
          });
          departments.reload();
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        destructive
        title={t('departments.deleteTitle', {
          name: dialog?.kind === 'delete' ? dialog.department.name : '',
        })}
        description={t('departments.deleteDescription')}
        confirmLabel={t('actions.delete')}
        onClose={closeDialog}
        onConfirm={async () => {
          if (dialog?.kind !== 'delete') return;
          const { department } = dialog;
          await api.deleteDepartment(department.id);
          toaster.show({
            type: 'success',
            title: t('toasts.deleted', { name: department.name }),
          });
          if (department.parentId) select(department.parentId);
          departments.reload();
        }}
      />
    </>
  );
}

/**
 * Every department under `id` with its direct member count: it changes when a department moves into or out of the
 * subtree or its members change, which is when the deduplicated total has to be read again.
 */
function subtreeKey(tree: Tree, id: string): string {
  const parts: string[] = [];
  const visit = (departmentId: string) => {
    parts.push(
      `${departmentId}:${tree.byId.get(departmentId)?.memberCount ?? 0}`,
    );
    for (const child of tree.children.get(departmentId) ?? []) visit(child.id);
  };
  visit(id);
  return parts.join(',');
}

function DepartmentDetails({
  tree,
  department,
  canManage,
  onDialog,
}: {
  readonly tree: Tree;
  readonly department: DepartmentView;
  readonly canManage: boolean;
  readonly onDialog: (dialog: Dialog) => void;
}): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  // The number including subdepartments counts each person once, which only the server can tell.
  const total = useLoad(
    () =>
      api.members(department.id, {
        includeDescendants: true,
        page: 1,
        pageSize: 1,
      }),
    subtreeKey(tree, department.id),
  );
  const members = useOrganizationPageLink('members', {
    search: { department: department.id },
  });
  const block = deleteBlock(tree, department.id);
  const parentPath =
    department.parentId === null
      ? undefined
      : departmentPath(tree, department.parentId).join(' / ');
  const deleteReason =
    block === undefined ? undefined : t(`delete.blocked.${block}`);
  return (
    <Panel
      title={t('details.title')}
      labelledBy='organization-details-title'
      actions={
        canManage ? (
          <>
            <Button
              variant='outline'
              size='sm'
              onClick={() => onDialog({ kind: 'create', parent: department })}
            >
              <PlusIcon />
              {t('actions.createChild')}
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => onDialog({ kind: 'rename', department })}
            >
              {t('actions.rename')}
            </Button>
            <Button
              variant='destructive'
              size='sm'
              disabled={block !== undefined}
              aria-describedby={
                deleteReason ? 'organization-delete-reason' : undefined
              }
              onClick={() => onDialog({ kind: 'delete', department })}
            >
              {t('actions.delete')}
            </Button>
          </>
        ) : undefined
      }
    >
      <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-sm'>
        <dt className='text-muted-foreground'>{t('fields.name')}</dt>
        <dd className='font-medium break-words'>{department.name}</dd>
        <dt className='text-muted-foreground'>{t('fields.parent')}</dt>
        <dd className='break-words'>{parentPath ?? '—'}</dd>
        <dt className='text-muted-foreground'>{t('fields.head')}</dt>
        <dd>{department.head?.nickname ?? '—'}</dd>
        <dt className='text-muted-foreground'>{t('fields.members')}</dt>
        <dd className='flex flex-wrap items-center gap-x-3 gap-y-1'>
          <span>
            {t('details.memberCount', {
              direct: department.memberCount,
              total:
                total.data?.meta.total ??
                (total.error ? '—' : department.memberCount),
            })}
          </span>
          {members ? (
            <Link
              to={members}
              className='text-primary underline-offset-4 hover:underline focus-visible:underline'
              aria-label={t('details.viewMembersOf', {
                name: department.name,
              })}
            >
              {t('details.viewMembers')}
            </Link>
          ) : null}
        </dd>
        <dt className='text-muted-foreground'>{t('fields.children')}</dt>
        <dd className='break-words'>
          {(tree.children.get(department.id) ?? [])
            .map((row) => row.name)
            .join(t('details.separator')) || '—'}
        </dd>
      </dl>
      {canManage && deleteReason ? (
        <p
          id='organization-delete-reason'
          className='mt-4 border-t pt-3 text-xs text-muted-foreground'
        >
          {deleteReason}
        </p>
      ) : null}
    </Panel>
  );
}

function TreeSkeleton(): ReactElement {
  return (
    <div className='grid gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]'>
      <Skeleton className='h-64 w-full rounded-xl' />
      <Skeleton className='h-48 w-full rounded-xl' />
    </div>
  );
}
