/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { type FlowEngine, useFlowEngine } from '@nocobase/flow-engine';
import { useMemoizedFn } from 'ahooks';
import { useEffect, useState } from 'react';
import type { Runtime } from '../runtime/createRuntime';

export function useRootEngine(): FlowEngine {
  const app = useApp();
  return useFlowEngine({ throwError: false }) ?? app.flowEngine;
}

/** Creates a runtime for as long as `source` stays the same, and disposes of it afterwards. */
export function useRuntime(source: unknown, create: (root: FlowEngine) => Promise<Runtime>) {
  const root = useRootEngine();
  const createRuntime = useMemoizedFn(create);
  const [state, setState] = useState<{ source?: unknown; runtime?: Runtime; error?: unknown }>({});
  useEffect(() => {
    let isActive = true;
    let runtime: Runtime | undefined;
    createRuntime(root)
      .then((created) => {
        if (isActive) {
          runtime = created;
          setState({ source, runtime });
        } else {
          created.dispose();
        }
      })
      .catch((error: unknown) => {
        console.error('[public-forms-v2] the form could not be rendered', error);
        if (isActive) {
          setState({ source, error });
        }
      });
    return () => {
      isActive = false;
      runtime?.dispose();
    };
  }, [root, source, createRuntime]);
  return state.source === source ? state : {};
}
