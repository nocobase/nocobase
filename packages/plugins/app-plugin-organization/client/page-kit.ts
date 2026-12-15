/** What the Departments and Members pages compose, for application-owned copies of those pages. */
export { DepartmentsView } from './components/departments-view.js';
export { MembersView } from './components/members-view.js';
export {
  AddMembersDialog,
  type AddMembersDialogProps,
} from './components/add-members-dialog.js';
export {
  ConfirmDialog,
  ErrorAlert,
  NameDialog,
  type ConfirmDialogProps,
  type NameDialogProps,
} from './components/dialogs.js';
export { Panel, TwoPanes } from './components/panel.js';
export { useCanManage } from './lib/access.js';
export {
  errorReason,
  useErrorMessage,
  useOrganizationTranslation,
} from './lib/i18n.js';
