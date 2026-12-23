import type { LocaleResource } from '@nocobase/i18n';

const display = {
  status: {
    draft: 'Draft',
    running: 'In approval',
    returned: 'Returned for changes',
    approved: 'Approved',
    rejected: 'Rejected',
    withdrawnToRevise: 'Withdrawn, awaiting changes',
    withdrawn: 'Canceled',
    terminated: 'Terminated',
    unassigned: 'Needs an assignee',
  },
  values: {
    yes: 'Yes',
    no: 'No',
  },
};

export type DisplayStatus = keyof typeof display.status;
export type DocumentDisplay = LocaleResource<typeof display>;

export default display;
