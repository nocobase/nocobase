import type { ReactElement } from 'react';
import { PositionForm } from '@nocobase/app-plugin-department/client/page-kit';

/** Add position (`new`) and Edit position (`:positionId`), as a dialog. */
export default function PositionFormPage(): ReactElement {
  return <PositionForm />;
}
