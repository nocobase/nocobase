/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { Form } from 'antd';
import { describe, expect, it, vi } from 'vitest';
import { CONTEXT_TYPE } from '../../../common/constants';
import { TriggerCustomActionConfig } from '../TriggerCustomActionConfig';

const remoteSelectState = vi.hoisted(() => ({
  translate: vi.fn((key: string) => 'translated: ' + key),
  type: 0,
  propsList: [] as Array<{
    mapOptions: (record: Record<string, unknown>) => { label: string | number; value: string | number };
    cacheKey?: string;
    onSearch?: (value: string) => void;
    request: () => Promise<any[]>;
  }>,
}));

const usersListMock = vi.fn();
const rolesListMock = vi.fn();

vi.mock('@nocobase/client-v2', () => ({
  RemoteSelect: (props: any) => {
    remoteSelectState.propsList.push(props);
    return <div data-testid={`remote-select:${props.cacheKey}`} />;
  },
}));

vi.mock('@nocobase/flow-engine', () => ({
  FlowContextSelector: () => null,
  useFlowEngine: () => ({
    context: {
      t: remoteSelectState.translate,
      api: {
        resource: (name: string) => ({
          list: name === 'users' ? usersListMock : rolesListMock,
        }),
      },
      dataSourceManager: {
        getDataSource: () => ({
          collectionManager: {
            getCollection: () => ({
              filterTargetKey: 'id',
              titleCollectionField: { name: 'title' },
            }),
          },
        }),
      },
    },
  }),
}));

vi.mock('@nocobase/plugin-workflow/client-v2', () => ({
  parseCollectionName: (value: string) => ['main', value],
  TriggerCollectionRecordSelect: () => <div data-testid="trigger-collection-record-select" />,
  useCurrentWorkflowContext: () => ({
    config: { type: remoteSelectState.type, collection: 'posts' },
  }),
  useWorkflowVariableOptions: () => [],
  WorkflowVariableJsonTextArea: () => <textarea aria-label="workflow-variable-json-textarea" />,
  WorkflowVariableWrapper: ({ render, value, onChange }: any) => render({ value, onChange }),
}));

usersListMock.mockImplementation(async () => ({
  data: {
    data: [{ id: 1, nickname: 'NocoBase' }],
  },
}));

rolesListMock.mockImplementation(async () => ({
  data: {
    data: [{ name: 'admin', title: 'Admin' }],
  },
}));

describe('TriggerCustomActionConfig', () => {
  it('keeps data labels literal, including template-like nicknames, but translates role templates', () => {
    remoteSelectState.propsList = [];
    remoteSelectState.type = CONTEXT_TYPE.MULTIPLE_RECORDS;
    try {
      render(
        <Form>
          <TriggerCustomActionConfig />
        </Form>,
      );
      const mapper = (key: string) => {
        const props = remoteSelectState.propsList.find((item) => item.cacheKey === key);
        if (!props) throw new Error('Expected a select for ' + key);
        return props.mapOptions;
      };
      const user = mapper('workflow-custom-action-trigger:users');
      const role = mapper('workflow-custom-action-trigger:roles');
      const record = mapper('workflow:custom-action-trigger-records:main:posts');
      remoteSelectState.translate.mockClear();
      expect(user({ id: 1, nickname: 'Sample actor' })).toEqual({ label: 'Sample actor', value: 1 });
      expect(user({ id: 2, nickname: '{{t("Admin")}}' }).label).toBe('{{t("Admin")}}');
      expect(role({ name: 'team', title: 'Demo role' }).label).toBe('Demo role');
      expect(record({ id: 3, title: 'Sample record' })).toEqual({ label: 'Sample record', value: 3 });
      expect(record({ id: 4, title: 0 }).label).toBe(0);
      expect(remoteSelectState.translate).not.toHaveBeenCalled();
      expect(role({ name: 'admin', title: '{{t("Admin")}}' }).label).toBe('translated: {{t("Admin")}}');
    } finally {
      remoteSelectState.type = CONTEXT_TYPE.GLOBAL;
    }
  });

  it('uses searchable remote selects for actor and role with debounced 200-item requests', async () => {
    vi.useFakeTimers();
    usersListMock.mockClear();
    rolesListMock.mockClear();
    remoteSelectState.propsList = [];

    try {
      render(
        <Form>
          <TriggerCustomActionConfig />
        </Form>,
      );

      expect(screen.getByTestId('remote-select:workflow-custom-action-trigger:users')).toBeInTheDocument();
      expect(screen.getByTestId('remote-select:workflow-custom-action-trigger:roles')).toBeInTheDocument();

      const getUserSelectProps = () =>
        remoteSelectState.propsList.filter((props) => props.cacheKey === 'workflow-custom-action-trigger:users').at(-1);
      const getRoleSelectProps = () =>
        remoteSelectState.propsList.filter((props) => props.cacheKey === 'workflow-custom-action-trigger:roles').at(-1);

      await getUserSelectProps()?.request();
      await getRoleSelectProps()?.request();

      expect(usersListMock).toHaveBeenLastCalledWith({ pageSize: 200 });
      expect(rolesListMock).toHaveBeenLastCalledWith({ pageSize: 200 });

      act(() => {
        getUserSelectProps()?.onSearch?.('No');
        getRoleSelectProps()?.onSearch?.('Ad');
      });

      await getUserSelectProps()?.request();
      await getRoleSelectProps()?.request();

      expect(usersListMock).toHaveBeenLastCalledWith({ pageSize: 200 });
      expect(rolesListMock).toHaveBeenLastCalledWith({ pageSize: 200 });

      await act(async () => {
        vi.advanceTimersByTime(300);
      });

      await getUserSelectProps()?.request();
      await getRoleSelectProps()?.request();

      expect(usersListMock).toHaveBeenLastCalledWith({
        pageSize: 200,
        filter: {
          nickname: {
            $includes: 'No',
          },
        },
      });
      expect(rolesListMock).toHaveBeenLastCalledWith({
        pageSize: 200,
        filter: {
          title: {
            $includes: 'Ad',
          },
        },
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
