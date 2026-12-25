import { useService } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { RouteDrawer } from '../../components/route-drawer.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import {
  departmentClientExtensionsToken,
  type MemberListAction,
} from '../../extensions.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { useBackToList, useMembersContext } from './context.js';

/**
 * The drawer of an action another plugin added to the member list (`actions/:actionKey`), such as Enterprise's import:
 * it renders that action's `Panel` under the action's `Title`, with the drawer's own close button. An address naming no registered action returns to the list.
 */
export function ActionPanel(): ReactElement | null {
  const { actionKey } = useParams();
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const back = useBackToList();
  const action = useService(departmentClientExtensionsToken)
    .memberListActions.list()
    .find((entry) => entry.key === actionKey);
  useEffect(() => {
    if (!action) back();
  }, [action, back]);
  if (!action) return null;
  const { Panel, Title } = action;
  return (
    <RouteDrawer
      title={Title ? <Title /> : t('actions.panel')}
      className='sm:max-w-3xl'
      // The list renders its entries again when the window crosses the phone width; return to the one shown now. On a
      // phone the search results replace the toolbar while a query is typed, so return to the search box keeping it.
      returnFocus={() =>
        document
          .querySelector(`[data-member-action="${CSS.escape(action.key)}"]`)
          ?.querySelector<HTMLElement>('button, a[href], [tabindex]') ??
        document.querySelector<HTMLElement>('[data-directory-search]')
      }
    >
      <PanelBody Panel={Panel} />
    </RouteDrawer>
  );
}

function PanelBody({
  Panel,
}: {
  readonly Panel: MemberListAction['Panel'];
}): ReactElement {
  const { close } = useRouteOverlay();
  const context = useMembersContext();
  return (
    <Panel
      close={() =>
        void close().catch((error: unknown) => {
          console.error('Failed to close the panel', error);
        })
      }
      refresh={context.reload}
    />
  );
}
