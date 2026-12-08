/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { ConfigProvider, Drawer, type DrawerProps } from 'antd';
import React, { useCallback, useState } from 'react';

export function WorkflowTaskMobileDrawer({ children, height = '72%', ...props }: DrawerProps) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const attach = useCallback((anchor: HTMLSpanElement | null) => {
    if (anchor) {
      setContainer(anchor.closest<HTMLElement>('.nb-ui-layout-mobile-viewport') ?? anchor.ownerDocument.body);
    }
  }, []);

  return (
    <>
      <span hidden ref={attach} />
      {container && (
        <Drawer
          {...props}
          placement="bottom"
          height={height}
          getContainer={container}
          rootStyle={container === container.ownerDocument.body ? undefined : { position: 'absolute' }}
          push={false}
          destroyOnClose
        >
          <ConfigProvider
            getPopupContainer={(trigger) => trigger?.closest<HTMLElement>('.ant-drawer-content') ?? container}
          >
            {children}
          </ConfigProvider>
        </Drawer>
      )}
    </>
  );
}
