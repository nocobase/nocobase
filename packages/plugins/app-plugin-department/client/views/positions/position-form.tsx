import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { useConfirm, useDiscardGuard } from '../../components/confirm.js';
import { LoadingRows } from '../../components/department-frame.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Switch } from '../../components/ui/switch.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type DepartmentApi,
  type Position,
} from '../../lib/api.js';
import { describeError, type DepartmentError } from '../../lib/errors.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { ErrorBar, OverlayFooter, Required } from '../members/shared.js';
import {
  holdersText,
  usePositionActions,
  usePositionsContext,
} from './shared.js';

/** On a phone the dialog opens as a sheet from the bottom edge. */
const PHONE_SHEET =
  'max-md:top-auto max-md:bottom-0 max-md:max-w-full max-md:translate-y-0 max-md:rounded-b-none max-md:pb-[env(safe-area-inset-bottom)]';

/** Reads one position by paging through the list; the API has no single-position read. */
async function findPosition(
  api: DepartmentApi,
  id: string,
): Promise<Position | null> {
  for (let page = 1; page <= 100; page += 1) {
    const result = await api.positions({ page, pageSize: 50 });
    const found = result.data.find((position) => position.id === id);
    if (found) return found;
    if (page * 50 >= result.meta.total) return null;
  }
  return null;
}

/** Add position (`new`) and Edit position (`:positionId`), as a dialog; read-only without `department.manage`. */
export function PositionForm(): ReactElement {
  const { positionId } = useParams();
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const context = usePositionsContext();
  const known = context.rows.find((position) => position.id === positionId);
  const loaded = useLoad(
    () => findPosition(api, positionId!),
    `position#${positionId}`,
    {
      enabled: !!positionId && !known,
    },
  );
  const access = useDepartmentAccess();
  if (!positionId && !access.loading)
    return <PositionEditor key='$new' manage={access.manage} />;
  const position = known ?? loaded.data;
  if (!position || access.loading)
    return (
      <RouteDialog
        title={positionId ? t('position.edit') : t('position.add')}
        className={PHONE_SHEET}
      >
        {loaded.error || loaded.data === null ? (
          <ErrorBar
            error={
              loaded.error
                ? describeError(loaded.error)
                : { key: 'errors.notFound', values: {}, metadata: {} }
            }
          />
        ) : (
          <LoadingRows rows={2} />
        )}
      </RouteDialog>
    );
  return (
    <PositionEditor
      key={position.id}
      position={position}
      manage={access.manage}
    />
  );
}

function PositionEditor({
  position,
  manage,
}: {
  readonly position?: Position;
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const mobile = useIsMobile();
  const context = usePositionsContext();
  const readOnly = !manage;
  const actions = usePositionActions(context.reload);
  const disabling = useConfirm();
  const [name, setName] = useState(position?.name ?? '');
  const [enabled, setEnabled] = useState(position?.enabled ?? true);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<DepartmentError>();
  const [pending, setPending] = useState(false);
  const dirty =
    name !== (position?.name ?? '') || enabled !== (position?.enabled ?? true);
  const guard = useDiscardGuard(dirty && !pending);
  const leave = () =>
    void navigate(
      { pathname: '..', search: location.search },
      { relative: 'path', replace: true },
    );
  const submit = async () => {
    const trimmed = name.trim();
    setError(undefined);
    if (!trimmed) return setNameError(t('validation.nameRequired'));
    if (trimmed.length > 50)
      return setNameError(t('validation.positionNameTooLong'));
    setPending(true);
    try {
      if (position) {
        if (
          !enabled &&
          position.enabled &&
          position.activeCount > 0 &&
          !(await actionsConfirm())
        )
          return;
        await api.updatePosition(position.id, {
          ...(trimmed !== position.name ? { name: trimmed } : {}),
          ...(enabled !== position.enabled ? { enabled } : {}),
        });
        toaster.show({ type: 'success', title: t('common.saved') });
      } else {
        await api.createPosition(trimmed);
        toaster.show({
          type: 'success',
          title: t('position.added', { name: trimmed }),
        });
      }
      context.reload();
      leave();
    } catch (failure) {
      const described = describeError(failure);
      if (described.reason === 'POSITION_NAME_TAKEN')
        setNameError(t('errors.POSITION_NAME_TAKEN', { name: trimmed }));
      else setError(described);
    } finally {
      setPending(false);
    }
  };
  // Disabling inside the dialog asks the same question as the list's switch.
  const actionsConfirm = () =>
    disabling.confirm({
      title: t('position.disableTitle', { name: position!.name }),
      description: t('position.disableConfirm', {
        count: position!.activeCount,
      }),
      confirmLabel: t('position.disable'),
    });
  return (
    <RouteDialog
      title={
        position
          ? t(readOnly ? 'position.viewTitle' : 'position.editTitle', {
              name: position.name,
            })
          : t('position.add')
      }
      className={PHONE_SHEET}
      beforeClose={guard.beforeClose}
      footer={
        <OverlayFooter
          readOnly={readOnly}
          pending={pending}
          onSubmit={() => void submit()}
        />
      }
    >
      <ErrorBar error={error} />
      <div className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='position-name'>
            <Required />
            {t('position.name')}
          </Label>
          <Input
            id='position-name'
            className='max-md:h-11 max-md:text-base'
            value={name}
            readOnly={readOnly}
            aria-required
            aria-invalid={!!nameError || undefined}
            aria-describedby={nameError ? 'position-name-error' : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
          />
          {nameError ? (
            <p id='position-name-error' className='text-sm text-destructive'>
              {nameError}
            </p>
          ) : null}
          {position ? (
            <p className='text-sm text-muted-foreground'>
              {t('position.renameHint')}
            </p>
          ) : null}
        </div>
        {position && mobile ? (
          <>
            <div className='space-y-3 rounded-lg border bg-muted/40 p-4 text-sm'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>
                  {t('position.current')}
                </span>
                <span>{holdersText(t, position)}</span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>
                  {t('position.columns.status')}
                </span>
                <label className='flex items-center gap-2'>
                  <Switch
                    checked={enabled}
                    disabled={readOnly}
                    onCheckedChange={setEnabled}
                  />
                  {enabled
                    ? t('position.status.enabled')
                    : t('position.status.disabled')}
                </label>
              </div>
              <p className='text-muted-foreground'>
                {enabled
                  ? t('position.enabledHint')
                  : t('position.disabledHint')}
              </p>
            </div>
            {position.everUsed ? (
              <p className='border-t pt-4 text-sm text-muted-foreground'>
                {t('position.inUseDetail')}
              </p>
            ) : readOnly ? null : (
              <div className='border-t pt-4'>
                <Button
                  variant='destructive'
                  className='h-11 w-full'
                  onClick={() =>
                    void actions.remove(position).then((removed) => {
                      if (removed) leave();
                    })
                  }
                >
                  {t('position.deleteAction')}
                </Button>
              </div>
            )}
          </>
        ) : null}
      </div>
      {guard.element}
      {actions.element}
      {disabling.element}
    </RouteDialog>
  );
}
