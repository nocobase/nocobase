import { useEffect, type ReactElement } from 'react';
import { Navigate, useOutletContext } from 'react-router';
import type { RolesOutletContext } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

/**
 * The New role address. A role is created from a dialog over the list, so links and bookmarks to this address return
 * to the list with that dialog open.
 */
export default function RoleCreate(): ReactElement {
  const { base, openCreate } = useOutletContext<RolesOutletContext>();
  useEffect(() => openCreate?.(), [openCreate]);
  return <Navigate replace to={{ pathname: base, search: '' }} />;
}
