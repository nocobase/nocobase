/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useMemoizedFn } from 'ahooks';
import { App, Space, Spin } from 'antd';
import React, { useEffect, useRef, useState } from 'react';

export function useWorkflowCopy<Args extends unknown[]>(label: string, copy: (...args: Args) => Promise<void>) {
  const { modal } = App.useApp();
  const pending = useRef<Promise<void> | null>(null);
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (!copying) {
      return;
    }
    let dialog: ReturnType<typeof modal.info>;
    const timer = setTimeout(() => {
      dialog = modal.info({
        getContainer: document.body,
        centered: true,
        width: 280,
        mask: true,
        maskClosable: false,
        keyboard: false,
        closable: false,
        icon: null,
        footer: null,
        content: (
          <Space role="status">
            <Spin size="small" />
            {label}
          </Space>
        ),
      });
    }, 1000);
    return () => {
      clearTimeout(timer);
      dialog?.destroy();
    };
  }, [copying, label, modal]);

  const runCopy = useMemoizedFn((...args: Args) => {
    if (!pending.current) {
      setCopying(true);
      pending.current = Promise.resolve()
        .then(() => copy(...args))
        .finally(() => {
          pending.current = null;
          setCopying(false);
        });
    }
    return pending.current;
  });

  return { copying, runCopy };
}
