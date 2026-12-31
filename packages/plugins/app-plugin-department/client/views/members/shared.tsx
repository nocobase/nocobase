import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useDepartmentWorkspace } from '../../hooks/use-department-workspace.js';
import type { DepartmentError } from '../../lib/errors.js';
import type { DepartmentEditorSession } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/** The error bar at the top of a drawer, such as a reporting loop with its chain. */
export function ErrorBar({
  error,
}: {
  readonly error: DepartmentError | undefined;
}): ReactElement | null {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  if (!error) return null;
  return (
    <Alert variant='destructive' className='mb-4'>
      <AlertDescription>{t(error.key, error.values)}</AlertDescription>
    </Alert>
  );
}

/** What the editor's session shows above the form. */
export function SessionHeader({
  session,
}: {
  readonly session: DepartmentEditorSession | undefined;
}): ReactElement | null {
  const Header = session?.Header;
  if (!Header) return null;
  return (
    <div className='mb-4 empty:hidden'>
      <Header />
    </div>
  );
}

/** Cancel and the saving button of a drawer or dialog; rendered as the overlay's `footer`, so Cancel closes it. */
export function OverlayFooter({
  onSubmit,
  pending,
  submitLabel,
  destructive,
  disabled,
  readOnly: viewOnly,
}: {
  readonly onSubmit?: () => void;
  readonly pending?: boolean;
  readonly submitLabel?: string;
  readonly destructive?: boolean;
  readonly disabled?: boolean;
  /** Only a Close button, for a viewer without `department.manage`; a read-only workspace always gets it. */
  readonly readOnly?: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { close, isClosing } = useRouteOverlay();
  const workspace = useDepartmentWorkspace();
  const readOnly = viewOnly || workspace.readOnly;
  const cancel = () =>
    void close().catch((error: unknown) => {
      console.error('Failed to close the panel', error);
    });
  return (
    <>
      <Button variant='outline' disabled={isClosing} onClick={cancel}>
        {readOnly ? t('actions.close') : t('common.cancel')}
      </Button>
      {readOnly ? null : (
        <Button
          variant={destructive ? 'destructive' : 'default'}
          disabled={pending || disabled}
          onClick={onSubmit}
        >
          {pending ? <Spinner /> : null}
          {submitLabel ?? t('common.save')}
        </Button>
      )}
    </>
  );
}

/**
 * The text of a mark's label. Every row reads the same, so assistive technology hears whose or which one it is; the name is
 * part of the label because the control takes its accessible name from the label around it, over an `aria-label`.
 */
export function MarkLabel({
  text,
  name,
}: {
  readonly text: string;
  readonly name: string;
}): ReactElement {
  return (
    <>
      <span aria-hidden>{text}</span>
      <span className='sr-only'>{name}</span>
    </>
  );
}
