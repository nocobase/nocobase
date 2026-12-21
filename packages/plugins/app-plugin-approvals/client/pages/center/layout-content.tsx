import type { ReactElement } from 'react';
import { Outlet } from 'react-router';

/** The center's pages render below; `/approvals` itself opens "Waiting for me" through the route's `defaultChild`. */
export default function ApprovalCenterLayout(): ReactElement {
  return <Outlet />;
}
