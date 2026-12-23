import { useApiClient } from '@nocobase/app-client';
import { useMemo } from 'react';

import { ChatApi } from './api.js';

export function useChatApi(): ChatApi {
  const api = useApiClient();
  return useMemo(() => new ChatApi(api), [api]);
}
