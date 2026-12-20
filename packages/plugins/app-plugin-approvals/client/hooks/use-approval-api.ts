import { useApiClient } from '@nocobase/app-client';
import { useMemo } from 'react';

import { approvalApi, type ApprovalApi } from '../lib/api.js';

export function useApprovalApi(): ApprovalApi {
  const client = useApiClient();
  return useMemo(() => approvalApi(client), [client]);
}
