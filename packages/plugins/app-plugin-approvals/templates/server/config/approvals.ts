import {
  defineApprovalsConfig,
  type ApprovalsConfigInput,
} from '@nocobase/app-plugin-approvals/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Set values in config.yml (approvals) or with the APPROVALS_* environment variables.
const approvals: AppConfigFactory<ApprovalsConfigInput> =
  defineApprovalsConfig();

export default approvals;
