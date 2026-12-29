/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Empty,
  Flex,
  Form,
  Input,
  List,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Switch,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { CheckboxProps, TableProps } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { css } from '@emotion/css';
import { Table, useApp, VariableInput } from '@nocobase/client-v2';
import type { APIClient } from '@nocobase/client-v2';
import { useFlowContext, type MetaTreeNode } from '@nocobase/flow-engine';
import { requiresStdioMigration, stdioMigrationMessage } from '../../common/mcp';
import { useT } from '../locale';
import { AI_MCP_TOOLS_DRAWER_WIDTH, AI_SETTINGS_DRAWER_WIDTH } from './drawerWidth';
import { useUnsavedChangesBeforeClose } from './useUnsavedChangesBeforeClose';

type APIClientLike = Pick<APIClient, 'resource'>;
type ResourceAction = (params?: Record<string, unknown>) => Promise<unknown>;
type APIResponse = {
  data?: {
    data?: unknown;
    count?: unknown;
  };
};
type MCPTransport = 'stdio' | 'http' | 'sse';
type KeyValueEntry = {
  name?: string;
  value?: string;
};
export type MCPRecord = {
  name: string;
  title?: string;
  description?: string;
  enabled?: boolean;
  fromFile?: boolean;
  transport: MCPTransport;
  command?: string | null;
  url?: string | null;
  args?: string[];
  env?: Record<string, string>;
  headers?: Record<string, string>;
  restart?: Record<string, unknown>;
  useUserContext?: boolean;
};
type MCPFormValues = Omit<MCPRecord, 'args' | 'env' | 'headers'> & {
  args?: string | string[];
  env?: KeyValueEntry[] | Record<string, string>;
  headers?: KeyValueEntry[] | Record<string, string>;
};
export type MCPTestResultData = {
  success: boolean;
  message?: string;
  error?: string;
  details?: string;
  toolsCount?: number;
  tools?: string[];
  toolsTruncated?: boolean;
};
export type MCPToolPermission = 'ASK' | 'ALLOW';
export type MCPToolEntry = {
  name: string;
  title: string;
  description?: string;
  serverName: string;
  permission: MCPToolPermission;
};
type MCPListResult = {
  data: MCPRecord[];
  total?: number;
};

const transportOptions: Array<{ label: string; value: MCPTransport }> = [
  { label: 'Stdio', value: 'stdio' },
  { label: 'HTTP (Streamable)', value: 'http' },
  { label: 'HTTP + SSE (Legacy)', value: 'sse' },
];

const transportColorMap: Record<MCPTransport, string> = {
  stdio: 'blue',
  http: 'green',
  sse: 'gold',
};

const fillHeightTableClassName = css`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  .ant-spin-nested-loading,
  .ant-spin-container,
  .ant-table,
  .ant-table-container {
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .ant-table-content {
    flex: 1;
    min-height: 0;
  }

  .ant-table-body {
    flex: 1;
    min-height: 0;
  }

  .ant-table-thead > tr > th {
    white-space: nowrap;
  }

  .ant-pagination {
    flex: 0 0 auto;
  }
`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isResourceAction = (value: unknown): value is ResourceAction => typeof value === 'function';

const readResponseData = (response: unknown): unknown => {
  if (!isRecord(response)) {
    return undefined;
  }
  return (response as APIResponse).data?.data ?? response.data;
};

const readResponseCount = (response: unknown): number | undefined => {
  if (!isRecord(response)) {
    return undefined;
  }
  const count = (response as APIResponse).data?.count;
  return typeof count === 'number' ? count : undefined;
};

const callResourceAction = async (
  apiClient: APIClientLike,
  resourceName: string,
  actionName: string,
  params?: Record<string, unknown>,
): Promise<unknown> => {
  const resource = apiClient.resource(resourceName) as Record<string, unknown>;
  const action = resource[actionName];
  if (!isResourceAction(action)) {
    throw new Error(`Missing resource action: ${resourceName}.${actionName}`);
  }
  return action(params);
};

const isMCPTransport = (value: unknown): value is MCPTransport =>
  value === 'stdio' || value === 'http' || value === 'sse';

const isMCPRecord = (value: unknown): value is MCPRecord =>
  isRecord(value) && typeof value.name === 'string' && isMCPTransport(value.transport);

const isMCPTestResult = (value: unknown): value is MCPTestResultData =>
  isRecord(value) && typeof value.success === 'boolean';

const isMCPToolEntry = (value: unknown): value is MCPToolEntry =>
  isRecord(value) &&
  typeof value.name === 'string' &&
  typeof value.title === 'string' &&
  typeof value.serverName === 'string';

const mapObjectToEntries = (value: Record<string, string> | null | undefined): KeyValueEntry[] =>
  Object.entries(value || {}).map(([name, entryValue]) => ({
    name,
    value: entryValue == null ? '' : String(entryValue),
  }));

const mapEntriesToObject = (value: KeyValueEntry[] | Record<string, string> | null | undefined) => {
  if (isRecord(value)) {
    return Object.entries(value).reduce<Record<string, string>>((result, [name, entryValue]) => {
      if (name) {
        result[name] = entryValue == null ? '' : String(entryValue);
      }
      return result;
    }, {});
  }
  return (Array.isArray(value) ? value : []).reduce<Record<string, string>>((result, item) => {
    if (!item?.name) {
      return result;
    }
    result[item.name] = item.value || '';
    return result;
  }, {});
};

const needsMigration = (record?: MCPRecord) => requiresStdioMigration(record?.transport, record?.fromFile);

export const isProtectedMCP = (record?: MCPRecord): boolean =>
  record?.transport === 'stdio' || record?.fromFile === true;
export const sanitizeMCPValues = (values: MCPFormValues): MCPRecord => {
  const transport = values.transport;
  const nextValues = {
    ...values,
    useUserContext: transport === 'stdio' ? false : values.useUserContext === true,
    args:
      typeof values.args === 'string'
        ? values.args
            .split(' ')
            .map((item) => item.trim())
            .filter(Boolean)
        : Array.isArray(values.args)
          ? values.args
          : [],
    env: mapEntriesToObject(values.env),
    headers: mapEntriesToObject(values.headers),
    restart: isRecord(values.restart) ? values.restart : {},
  };

  delete nextValues.fromFile;
  if (transport === 'stdio') {
    return {
      ...nextValues,
      url: null,
      headers: {},
    };
  }

  return {
    ...nextValues,
    command: null,
    args: [],
    env: {},
    restart: {},
  };
};

export const toMCPFormValues = (record: MCPRecord): MCPFormValues => ({
  ...record,
  args: Array.isArray(record.args) ? record.args.join(' ') : '',
  env: mapObjectToEntries(record.env),
  headers: mapObjectToEntries(record.headers),
  restart: isRecord(record.restart) ? record.restart : {},
});

export const getMCPToolsByServer = (
  toolsMap: Record<string, MCPToolEntry[]> | null | undefined,
  serverName: string,
): MCPToolEntry[] => {
  const tools = toolsMap?.[serverName];
  return Array.isArray(tools) ? tools.filter(isMCPToolEntry) : [];
};

export async function listMCPClients(apiClient: APIClientLike): Promise<MCPListResult> {
  const response = await callResourceAction(apiClient, 'aiMcpClients', 'list', { paginate: false });
  const data = readResponseData(response);
  return {
    data: Array.isArray(data) ? data.filter(isMCPRecord) : [],
    total: readResponseCount(response),
  };
}

export async function testMCPConnection(apiClient: APIClientLike, values: MCPFormValues, record?: MCPRecord) {
  if (needsMigration(record)) return null;
  const response = await callResourceAction(
    apiClient,
    'aiMcpClients',
    'testConnection',
    record?.transport === 'stdio' ? { filterByTk: record.name } : { values: sanitizeMCPValues(values) },
  );
  const data = readResponseData(response);
  return isMCPTestResult(data) ? data : null;
}

export async function createMCPClient(apiClient: APIClientLike, values: MCPFormValues) {
  await callResourceAction(apiClient, 'aiMcpClients', 'create', {
    values: sanitizeMCPValues(values),
  });
}

export async function updateMCPClient(apiClient: APIClientLike, values: MCPFormValues, name: string) {
  await callResourceAction(apiClient, 'aiMcpClients', 'update', {
    values: sanitizeMCPValues(values),
    filterByTk: name,
  });
}

export async function deleteMCPClient(apiClient: APIClientLike, name: string) {
  await callResourceAction(apiClient, 'aiMcpClients', 'destroy', {
    filterByTk: name,
  });
}

export async function deleteMCPClients(apiClient: APIClientLike, names: string[]) {
  await callResourceAction(apiClient, 'aiMcpClients', 'destroy', {
    filterByTk: names,
  });
}

export async function updateMCPClientEnabled(apiClient: APIClientLike, name: string, enabled: boolean) {
  await callResourceAction(apiClient, 'aiMcpClients', 'update', {
    filterByTk: name,
    values: { enabled },
  });
}

export async function rebuildMCPClient(apiClient: APIClientLike) {
  await callResourceAction(apiClient, 'aiMcpClients', 'rebuildClient');
}

export async function listMCPTools(
  apiClient: APIClientLike,
  serverName: string,
  savedOnly = false,
): Promise<MCPToolEntry[]> {
  const response = savedOnly
    ? await callResourceAction(apiClient, 'aiMcpClients', 'listSavedTools', { filterByTk: serverName })
    : await callResourceAction(apiClient, 'aiMcpClients', 'listTools');
  const data = readResponseData(response);
  return isRecord(data) ? getMCPToolsByServer(data as Record<string, MCPToolEntry[]>, serverName) : [];
}

export async function updateMCPToolPermission(
  apiClient: APIClientLike,
  toolName: string,
  permission: MCPToolPermission,
) {
  await callResourceAction(apiClient, 'aiMcpClients', 'updateToolPermission', {
    values: {
      toolName,
      permission,
    },
  });
}

const createInitialValues = (): MCPFormValues => ({
  name: '',
  title: '',
  enabled: true,
  transport: 'http',
  useUserContext: false,
  command: '',
  url: '',
  args: '',
  env: [],
  headers: [],
  restart: {},
});

export const createMCPRequestVariableNode = (t: (key: string) => string): MetaTreeNode => ({
  name: 'request',
  title: t('NocoBase request'),
  type: 'object',
  paths: ['request'],
  children: [
    {
      name: 'headers',
      title: 'headers',
      type: 'object',
      paths: ['request', 'headers'],
      children: [
        { name: 'x-app', title: 'X-App', type: 'string', paths: ['request', 'headers', 'x-app'] },
        { name: 'x-locale', title: 'X-Locale', type: 'string', paths: ['request', 'headers', 'x-locale'] },
        { name: 'x-hostname', title: 'X-Hostname', type: 'string', paths: ['request', 'headers', 'x-hostname'] },
        { name: 'x-timezone', title: 'X-Timezone', type: 'string', paths: ['request', 'headers', 'x-timezone'] },
        { name: 'x-role', title: 'X-Role', type: 'string', paths: ['request', 'headers', 'x-role'] },
        {
          name: 'x-authenticator',
          title: 'X-Authenticator',
          type: 'string',
          paths: ['request', 'headers', 'x-authenticator'],
        },
      ],
    },
    {
      name: 'token',
      title: 'Token',
      type: 'string',
      paths: ['request', 'token'],
    },
  ],
});

const cloneMetaTreeNodeWithRoot = (node: MetaTreeNode, rootName: string): MetaTreeNode => {
  const cloneChildren = (children: MetaTreeNode[] | (() => Promise<MetaTreeNode[]>) | undefined) => {
    if (!children) {
      return undefined;
    }
    if (typeof children === 'function') {
      return async () => {
        const resolved = await children();
        return resolved.map((child) => cloneMetaTreeNodeWithRoot(child, rootName));
      };
    }
    return children.map((child) => cloneMetaTreeNodeWithRoot(child, rootName));
  };

  const paths = node.paths?.length ? [rootName, ...node.paths.slice(1)] : [rootName];
  return {
    ...node,
    name: paths.length === 1 ? rootName : node.name,
    paths,
    children: cloneChildren(node.children),
  };
};

const useMCPCurrentUserNodes = (enabled: boolean): MetaTreeNode[] => {
  const flowContext = useFlowContext();
  const t = useT();
  return useMemo(() => {
    if (!enabled) {
      return [];
    }
    const userNode = flowContext.getPropertyMetaTree?.().find((node) => node.name === 'user');
    return [userNode ? cloneMetaTreeNodeWithRoot(userNode, '$user') : null, createMCPRequestVariableNode(t)].filter(
      (node): node is MetaTreeNode => Boolean(node),
    );
  }, [enabled, flowContext, t]);
};

type MCPVariableInputProps = React.ComponentProps<typeof VariableInput> & {
  variableScope?: 'env' | 'user';
};

const MCPVariableInput: React.FC<MCPVariableInputProps> = ({ variableScope = 'env', ...props }) => {
  const form = Form.useFormInstance<MCPFormValues>();
  const useUserContext = Form.useWatch('useUserContext', form);
  const extraNodes = useMCPCurrentUserNodes(variableScope === 'user' && useUserContext === true);

  return (
    <VariableInput
      {...props}
      readOnly={props.readOnly || props.disabled}
      namespaces={['$env']}
      extraNodes={extraNodes}
    />
  );
};

const UserContextCheckbox: React.FC<CheckboxProps & { tooltip?: React.ReactNode }> = ({ tooltip, ...props }) => {
  const form = Form.useFormInstance<MCPFormValues>();
  const transport = Form.useWatch('transport', form);
  const disabled = transport === 'stdio';

  useEffect(() => {
    if (disabled && !props.disabled && form.getFieldValue('useUserContext')) {
      form.setFieldValue('useUserContext', false);
    }
  }, [disabled, form, props.disabled]);

  const checkbox = <Checkbox {...props} disabled={disabled || props.disabled} />;
  return tooltip ? <Tooltip title={tooltip}>{checkbox}</Tooltip> : checkbox;
};

const KeyValueList: React.FC<{
  value?: KeyValueEntry[] | Record<string, string>;
  onChange?: (value: KeyValueEntry[]) => void;
  disabled?: boolean;
  addLabel: string;
  variableScope?: 'env' | 'user';
}> = ({ value, onChange, addLabel, variableScope = 'env', disabled = false }) => {
  const t = useT();
  const entries = Array.isArray(value) ? value : mapObjectToEntries(value);
  const updateEntry = (index: number, key: keyof KeyValueEntry, nextValue: string) => {
    const nextEntries = [...entries];
    nextEntries[index] = { ...nextEntries[index], [key]: nextValue };
    onChange?.(nextEntries);
  };
  return (
    <Flex vertical gap="small">
      {entries.map((entry, index) => (
        <Flex key={index} gap="small" align="baseline">
          <Input
            disabled={disabled}
            aria-label={t('Name')}
            placeholder={t('Name')}
            value={entry.name}
            onChange={(event) => updateEntry(index, 'name', event.target.value)}
          />
          <MCPVariableInput
            disabled={disabled}
            variableScope={variableScope}
            value={entry.value}
            onChange={(nextValue) => updateEntry(index, 'value', nextValue)}
          />
          <Button
            disabled={disabled}
            aria-label={t('Delete')}
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => onChange?.(entries.filter((_, currentIndex) => currentIndex !== index))}
          />
        </Flex>
      ))}
      <Button
        disabled={disabled}
        type="dashed"
        icon={<PlusOutlined />}
        onClick={() => onChange?.([...entries, { name: '', value: '' }])}
      >
        {addLabel}
      </Button>
    </Flex>
  );
};

const MCPForm: React.FC<{
  record?: MCPRecord;
  testResult: MCPTestResultData | null;
  testing: boolean;
}> = ({ record, testResult, testing }) => {
  const t = useT();
  const readOnly = isProtectedMCP(record);
  const migrationRequired = needsMigration(record);
  const form = Form.useFormInstance<MCPFormValues>();
  const transport = Form.useWatch('transport', form);
  const isStdio = transport === 'stdio';
  const isRemote = transport === 'http' || transport === 'sse';

  return (
    <>
      <Alert
        type={migrationRequired ? 'warning' : 'info'}
        showIcon
        message={t(
          migrationRequired
            ? stdioMigrationMessage
            : readOnly
              ? 'This MCP server is managed by deployment configuration. Only its enabled state can be changed.'
              : 'Stdio MCP servers can only be configured in storage/ai/mcp/servers.json.',
        )}
        style={{ marginBottom: 16 }}
      />
      <Form.Item name="name" label={t('Name')} rules={[{ required: true }]}>
        <Input disabled={!!record} />
      </Form.Item>
      <Form.Item name="title" label={t('Title')} rules={readOnly ? [] : [{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item name="description" label={t('Description')}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} />
      </Form.Item>
      <Form.Item name="transport" label={t('Transport')} rules={[{ required: true }]}>
        <Select
          options={transportOptions
            .filter((item) => item.value !== 'stdio' || isStdio)
            .map((item) => ({ ...item, label: t(item.label) }))}
        />
      </Form.Item>
      <Form.Item name="useUserContext" label={t('Depends on current user')} valuePropName="checked">
        <UserContextCheckbox
          disabled={readOnly}
          tooltip={t(
            'When enabled, URL and headers can use current user variables and NocoBase request variables. Stdio transport is not supported.',
          )}
        />
      </Form.Item>
      {isStdio ? (
        <>
          <Form.Item name="command" label={t('Command')} rules={[{ required: true }]}>
            <MCPVariableInput disabled={readOnly} placeholder={t('For example: npx, uvx, node')} />
          </Form.Item>
          <Form.Item name="args" label={t('Arguments')}>
            <MCPVariableInput disabled={readOnly} placeholder={t('Space-separated args, e.g.: -u --flag value')} />
          </Form.Item>
          <Form.Item name="env" label={t('Environment variables')}>
            <KeyValueList disabled={readOnly} addLabel={t('Add variable')} />
          </Form.Item>
        </>
      ) : null}
      {isRemote ? (
        <>
          <Form.Item name="url" label={t('URL')} rules={[{ required: true }]}>
            <MCPVariableInput
              disabled={readOnly}
              variableScope="user"
              placeholder={t('For example: https://example.com/mcp')}
            />
          </Form.Item>
          <Form.Item name="headers" label={t('Headers')}>
            <KeyValueList disabled={readOnly} variableScope="user" addLabel={t('Add request header')} />
          </Form.Item>
        </>
      ) : null}
      <TestConnectionResult result={testResult} loading={testing} />
    </>
  );
};

const TestConnectionResult: React.FC<{ result: MCPTestResultData | null; loading: boolean }> = ({
  result,
  loading,
}) => {
  const t = useT();
  if (loading) {
    return (
      <Flex justify="center" gap="small" role="status">
        <Spin />
        <span>{t('Testing connection...')}</span>
      </Flex>
    );
  }
  if (!result) {
    return null;
  }
  if (result.success) {
    return (
      <Alert
        type="success"
        showIcon
        icon={<CheckCircleOutlined />}
        message={t('Connection Successful')}
        description={
          <Flex vertical gap="small">
            <span>{t('Successfully connected to MCP server')}</span>
            <span>
              {t('Tools found')}: {result.toolsCount}
            </span>
            {result.tools?.length ? (
              <Space wrap>
                {result.tools.map((tool) => (
                  <Tag key={tool}>{tool}</Tag>
                ))}
                {result.toolsTruncated ? <span>...</span> : null}
              </Space>
            ) : null}
          </Flex>
        }
      />
    );
  }
  return (
    <Alert
      type="error"
      showIcon
      icon={<CloseCircleOutlined />}
      message={t('Connection Failed')}
      description={
        <Flex vertical gap="small">
          <span>{result.error || t('Failed to connect to MCP server')}</span>
          {result.details ? <Typography.Text code>{result.details}</Typography.Text> : null}
        </Flex>
      }
    />
  );
};

const MCPToolsList: React.FC<{ record: MCPRecord; rebuilding: boolean }> = ({ record, rebuilding }) => {
  const app = useApp();
  const t = useT();
  const savedOnly = needsMigration(record);
  const { message } = App.useApp();
  const [tools, setTools] = useState<MCPToolEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingToolNames, setUpdatingToolNames] = useState<Set<string>>(new Set());
  const messageRef = useRef(message);
  const tRef = useRef(t);

  messageRef.current = message;
  tRef.current = t;

  useEffect(() => {
    let ignore = false;
    const loadTools = async () => {
      setLoading(true);
      try {
        const nextTools = await listMCPTools(app.apiClient, record.name, savedOnly);
        if (!ignore) {
          setTools(nextTools);
        }
      } catch (error) {
        if (!ignore) {
          messageRef.current.error(error instanceof Error ? error.message : tRef.current('Failed to load MCP tools'));
          setTools([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };
    loadTools().catch((error: unknown) => {
      console.error(error);
    });
    return () => {
      ignore = true;
    };
  }, [app.apiClient, record.name, savedOnly]);

  const handlePermissionChange = async (toolName: string, permission: MCPToolPermission) => {
    if (savedOnly || updatingToolNames.has(toolName)) return;
    const previousPermission = tools.find((tool) => tool.name === toolName)?.permission;
    setUpdatingToolNames((current) => new Set(current).add(toolName));
    setTools((currentTools) => currentTools.map((tool) => (tool.name === toolName ? { ...tool, permission } : tool)));
    try {
      await updateMCPToolPermission(app.apiClient, toolName, permission);
    } catch (error) {
      setTools((currentTools) =>
        currentTools.map((tool) =>
          tool.name === toolName && previousPermission ? { ...tool, permission: previousPermission } : tool,
        ),
      );
      messageRef.current.error(
        error instanceof Error ? error.message : tRef.current('Failed to update tool permission'),
      );
    } finally {
      setUpdatingToolNames((current) => {
        const next = new Set(current);
        next.delete(toolName);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <Flex justify="center">
        <Spin />
      </Flex>
    );
  }
  if (!tools.length) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
          savedOnly ? t('No saved tool permissions. Migrate and enable this server to see all tools.') : t('No data')
        }
      />
    );
  }
  return (
    <List
      itemLayout="vertical"
      header={
        savedOnly && (
          <Alert
            type="info"
            showIcon
            message={t('Only tools with saved permissions are shown. The list may be incomplete.')}
          />
        )
      }
      dataSource={tools}
      pagination={{
        pageSize: 10,
        hideOnSinglePage: false,
        size: 'small',
        showTotal: (total) => t('Total {{count}} items', { count: total }),
      }}
      renderItem={(tool) => (
        <List.Item
          key={tool.name}
          extra={
            <Space>
              <Typography.Text type="secondary">{t('Permission')}</Typography.Text>
              {savedOnly ? (
                <Typography.Text>{tool.permission === 'ALLOW' ? t('Allow') : t('Ask')}</Typography.Text>
              ) : (
                <Segmented
                  size="small"
                  name={tool.name}
                  options={[
                    { label: t('Ask'), value: 'ASK' },
                    { label: t('Allow'), value: 'ALLOW' },
                  ]}
                  value={tool.permission}
                  disabled={rebuilding || updatingToolNames.has(tool.name)}
                  onChange={(value) => handlePermissionChange(tool.name, value as MCPToolPermission)}
                />
              )}
            </Space>
          }
        >
          <div>{tool.title}</div>
          {tool.description ? (
            <Typography.Paragraph type="secondary" ellipsis={{ rows: 3, expandable: 'collapsible' }}>
              {tool.description}
            </Typography.Paragraph>
          ) : null}
        </List.Item>
      )}
    />
  );
};

const EnabledSwitch: React.FC<{ record: MCPRecord; rebuilding: boolean; onUpdated: () => Promise<void> }> = ({
  record,
  rebuilding,
  onUpdated,
}) => {
  const app = useApp();
  const [loading, setLoading] = useState(false);
  const migrationRequired = needsMigration(record);
  const handleChange = async (enabled: boolean) => {
    setLoading(true);
    try {
      await updateMCPClientEnabled(app.apiClient, record.name, enabled);
      await rebuildMCPClient(app.apiClient);
      await onUpdated();
    } finally {
      setLoading(false);
    }
  };
  return (
    <Switch
      size="small"
      checked={!migrationRequired && record.enabled !== false}
      loading={loading}
      disabled={migrationRequired || rebuilding}
      onChange={handleChange}
    />
  );
};

export const MCPSettingsPage: React.FC = () => {
  const app = useApp();
  const ctx = useFlowContext();
  const t = useT();
  const { message, modal } = App.useApp();
  const { token } = theme.useToken();
  const [clients, setClients] = useState<MCPRecord[]>([]);
  const legacyServers = clients.filter(needsMigration);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [rebuilding, setRebuilding] = useState(false);
  const rebuildTailRef = useRef<Promise<void>>(Promise.resolve());
  const rebuildPendingCountRef = useRef(0);
  const actionLinkStyle = useMemo<React.CSSProperties>(
    () => ({
      color: token.colorPrimary,
      marginInline: -token.paddingSM,
      paddingBlockEnd: token.paddingSM,
      paddingBlockStart: token.paddingSM + token.paddingXS,
      paddingInlineEnd: token.paddingXS + token.paddingSM,
      paddingInlineStart: token.paddingSM,
    }),
    [token.colorPrimary, token.paddingSM, token.paddingXS],
  );

  const rebuildClient = useCallback(async () => {
    rebuildPendingCountRef.current += 1;
    setRebuilding(true);
    const task = rebuildTailRef.current
      .catch(() => undefined)
      .then(async () => {
        await rebuildMCPClient(app.apiClient);
      });
    rebuildTailRef.current = task.finally(() => {
      rebuildPendingCountRef.current -= 1;
      if (rebuildPendingCountRef.current === 0) {
        setRebuilding(false);
      }
    });
    return task;
  }, [app.apiClient]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listMCPClients(app.apiClient);
      setClients(result.data);
      setSelectedRowKeys((keys) =>
        keys.filter((key) => result.data.some((record) => record.name === key && !isProtectedMCP(record))),
      );
    } finally {
      setLoading(false);
    }
  }, [app.apiClient]);

  useEffect(() => {
    refresh().catch((error: unknown) => {
      console.error(error);
      setLoading(false);
    });
  }, [refresh]);

  const openCreateDrawer = () => {
    ctx.viewer.open({
      type: 'drawer',
      width: AI_SETTINGS_DRAWER_WIDTH,
      closable: true,
      content: <MCPSettingsDrawerContent rebuilding={rebuilding} rebuildClient={rebuildClient} onSubmitted={refresh} />,
    });
  };

  const openEditDrawer = (record: MCPRecord) => {
    ctx.viewer.open({
      type: 'drawer',
      width: AI_SETTINGS_DRAWER_WIDTH,
      closable: true,
      content: (
        <MCPSettingsDrawerContent
          record={record}
          rebuilding={rebuilding}
          rebuildClient={rebuildClient}
          onSubmitted={refresh}
        />
      ),
    });
  };

  const handleBulkDelete = async () => {
    const names = selectedRowKeys.filter((key): key is string => typeof key === 'string');
    if (!names.length) {
      return;
    }
    if (names.some((name) => !clients.some((record) => record.name === name && !isProtectedMCP(record)))) {
      message.warning(
        t('This MCP server is managed by deployment configuration. Only its enabled state can be changed.'),
      );
      setSelectedRowKeys([]);
      return;
    }
    await deleteMCPClients(app.apiClient, names);
    await rebuildClient();
    setSelectedRowKeys([]);
    message.success(t('Saved successfully'));
    await refresh();
  };

  const columns: TableProps<MCPRecord>['columns'] = [
    {
      title: t('Name'),
      dataIndex: 'name',
    },
    {
      title: t('Title'),
      dataIndex: 'title',
    },
    {
      title: t('Transport'),
      dataIndex: 'transport',
      render: (transport: MCPTransport, record) => {
        const label = transportOptions.find((item) => item.value === transport)?.label || transport;
        return (
          <>
            <Tag color={transportColorMap[transport]}>{t(label)}</Tag>
            {needsMigration(record) && <Tag color="warning">{t('Migration required')}</Tag>}
          </>
        );
      },
    },
    {
      title: t('Enabled'),
      dataIndex: 'enabled',
      render: (_, record) => <EnabledSwitch record={record} rebuilding={rebuilding} onUpdated={refresh} />,
    },
    {
      title: t('Actions'),
      key: 'actions',
      render: (_, record) => (
        <Space size={token.marginXS}>
          <Button
            type="link"
            style={actionLinkStyle}
            onClick={() => {
              ctx.viewer.open({
                type: 'drawer',
                width: AI_MCP_TOOLS_DRAWER_WIDTH,
                closable: true,
                content: <MCPToolsDrawerContent record={record} rebuilding={rebuilding} />,
              });
            }}
          >
            {needsMigration(record) ? t('View tools') : t('View')}
          </Button>
          <Button type="link" style={actionLinkStyle} onClick={() => openEditDrawer(record)}>
            {needsMigration(record) ? t('View configuration') : t('Edit')}
          </Button>
          <Popconfirm
            disabled={isProtectedMCP(record)}
            title={t('Delete record')}
            description={t('Are you sure you want to delete it?')}
            onConfirm={async () => {
              if (isProtectedMCP(record)) return;
              await deleteMCPClient(app.apiClient, record.name);
              await rebuildClient();
              message.success(t('Saved successfully'));
              await refresh();
            }}
          >
            <Tooltip
              title={
                needsMigration(record)
                  ? t(stdioMigrationMessage)
                  : isProtectedMCP(record)
                    ? t(
                        'This MCP server is managed by deployment configuration. Only its enabled state can be changed.',
                      )
                    : undefined
              }
            >
              <Button
                type="link"
                style={actionLinkStyle}
                disabled={isProtectedMCP(record)}
                aria-label={`${t('Delete')}: ${record.name}`}
              >
                {t('Delete')}
              </Button>
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}
      styles={{
        body: {
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          minHeight: 0,
        },
      }}
    >
      <Flex vertical gap="middle" style={{ flex: 1, minHeight: 0 }}>
        {legacyServers.length > 0 && (
          <Alert
            type="warning"
            showIcon
            message={t('Migration required')}
            description={
              <>
                {t(stdioMigrationMessage)}
                <div>
                  {legacyServers.map((record) => (
                    <Tag key={record.name}>{record.name}</Tag>
                  ))}
                </div>
              </>
            }
          />
        )}
        <Flex justify="end" wrap="wrap" gap="middle">
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => refresh()}>
              {t('Refresh')}
            </Button>
            <Popconfirm
              title={t('Delete record')}
              description={t('Are you sure you want to delete it?')}
              disabled={!selectedRowKeys.length || rebuilding}
              onConfirm={handleBulkDelete}
            >
              <Button icon={<DeleteOutlined />} disabled={!selectedRowKeys.length || rebuilding}>
                {t('Delete')}
              </Button>
            </Popconfirm>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateDrawer} disabled={rebuilding}>
              {t('Add new')}
            </Button>
          </Space>
        </Flex>
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0 }}>
          <Table<MCPRecord>
            rowKey="name"
            loading={loading}
            columns={columns}
            dataSource={clients}
            className={fillHeightTableClassName}
            rowSelection={{
              selectedRowKeys,
              onChange: setSelectedRowKeys,
              getCheckboxProps: (record) => ({ disabled: isProtectedMCP(record) }),
            }}
            pagination={{
              defaultPageSize: 20,
              showTotal: (total) => t('Total {{count}} items', { count: total }),
            }}
            scroll={{ x: 'max-content', y: '100%' }}
          />
        </div>
      </Flex>
    </Card>
  );
};

type MCPSettingsDrawerContentProps = {
  record?: MCPRecord;
  rebuilding: boolean;
  rebuildClient: () => Promise<void>;
  onSubmitted: () => Promise<void>;
};

const MCPSettingsDrawerContent: React.FC<MCPSettingsDrawerContentProps> = (props) => {
  const { message } = App.useApp();

  return (
    <App component={false}>
      <MCPSettingsDrawerContentInner {...props} message={message} />
    </App>
  );
};

const MCPSettingsDrawerContentInner: React.FC<
  MCPSettingsDrawerContentProps & { message: ReturnType<typeof App.useApp>['message'] }
> = ({ record, rebuilding, rebuildClient, onSubmitted, message }) => {
  const app = useApp();
  const ctx = useFlowContext();
  const t = useT();
  const { modal } = App.useApp();
  const [form] = Form.useForm<MCPFormValues>();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<MCPTestResultData | null>(null);
  const [formDirty, setFormDirty] = useState(false);
  const readOnly = isProtectedMCP(record);
  const initialValues = useMemo(() => (record ? toMCPFormValues(record) : createInitialValues()), [record]);
  const { Header, Footer } = ctx.view;

  useEffect(() => {
    form.setFieldsValue(initialValues);
  }, [form, initialValues]);

  const requestClose = useUnsavedChangesBeforeClose({
    view: ctx.view,
    form,
    initialValues,
    dirty: formDirty,
    title: t('Unsaved changes'),
    content: t("Are you sure you don't want to save?"),
  });

  const runTestConnection = async () => {
    const values = form.getFieldsValue(true);
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testMCPConnection(app.apiClient, values, record);
      setTestResult(result);
      return result?.success;
    } catch (error) {
      setTestResult({
        success: false,
        error: error instanceof Error ? error.message : t('An error occurred while testing the connection'),
      });
      return undefined;
    } finally {
      setTesting(false);
    }
  };

  const handleFinish = async (values: MCPFormValues) => {
    if (readOnly) return;
    setSaving(true);
    try {
      const passed = await runTestConnection();
      if (passed === undefined) return;
      if (!passed) {
        if (sanitizeMCPValues(values).useUserContext !== true) {
          return;
        }
        const confirmed = await modal.confirm({
          title: t('Connection test failed'),
          content: t(
            'The MCP server uses current user variables and the connection test failed. Do you want to save it anyway?',
          ),
          okText: t('Save anyway'),
          cancelText: t('Cancel'),
        });
        if (!confirmed) {
          return;
        }
      }
      if (record) {
        await updateMCPClient(app.apiClient, values, record.name);
      } else {
        await createMCPClient(app.apiClient, values);
      }
      await rebuildClient();
      message.success(t('Saved successfully'));
      await onSubmitted();
      await ctx.view.close(undefined, true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Header title={needsMigration(record) ? t('View configuration') : record ? t('Edit record') : t('Add new')} />
      <Spin spinning={saving}>
        <Form<MCPFormValues>
          form={form}
          disabled={readOnly}
          layout="vertical"
          onFinish={handleFinish}
          onValuesChange={() => setFormDirty(true)}
        >
          <MCPForm record={record} testResult={testResult} testing={testing} />
        </Form>
      </Spin>
      <Footer>
        <Flex justify="end" gap="small">
          <Space>
            <Button disabled={needsMigration(record)} loading={testing} onClick={() => runTestConnection()}>
              {t('Test flight')}
            </Button>
            <Button onClick={requestClose}>{t('Cancel')}</Button>
            <Button
              type="primary"
              disabled={readOnly}
              loading={saving || testing || rebuilding}
              onClick={() => form.submit()}
            >
              {t('Submit')}
            </Button>
          </Space>
        </Flex>
      </Footer>
    </>
  );
};

const MCPToolsDrawerContent: React.FC<{ record: MCPRecord; rebuilding: boolean }> = ({ record, rebuilding }) => {
  const ctx = useFlowContext();
  const t = useT();
  const { Header } = ctx.view;
  return (
    <>
      <Header title={t('MCP tools')} />
      <MCPToolsList record={record} rebuilding={rebuilding} />
    </>
  );
};

export default MCPSettingsPage;
