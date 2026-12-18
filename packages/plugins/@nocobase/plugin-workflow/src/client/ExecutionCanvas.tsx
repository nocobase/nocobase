/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Breadcrumb, Button, Dropdown, message, Modal, Result, Space, Spin, Tag, Tooltip, Typography } from 'antd';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  ActionContextProvider,
  cx,
  Input,
  SchemaComponent,
  useAPIClient,
  useApp,
  useCompile,
  useDocumentTitle,
  usePlugin,
  useRequest,
  useResourceActionContext,
} from '@nocobase/client';
import { str2moment } from '@nocobase/utils/client';

import {
  DownOutlined,
  ExclamationCircleFilled,
  StopOutlined,
  ReloadOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import WorkflowPlugin from '.';
import { CanvasContent } from './CanvasContent';
import { StatusButton } from './components/StatusButton';
import { ExecutionReasonOptionsMap, ExecutionStatusOptionsMap, JobStatusOptions } from './constants';
import { FlowContext, useFlowContext } from './FlowContext';
import { lang, NAMESPACE } from './locale';
import { LogCollapse } from './nodes';
import useStyles from './style';
import { getWorkflowDetailPath, getWorkflowExecutionsPath, linkNodes } from './utils';
import { get } from 'lodash';

function attachJobs(nodes, jobs: any[] = []): void {
  const nodesMap = new Map();
  nodes.forEach((item) => {
    item.jobs = [];
    nodesMap.set(item.id, item);
  });
  jobs.forEach((item) => {
    const node = nodesMap.get(item.nodeId);
    if (!node) {
      return;
    }
    node.jobs.push(item);
    item.node = {
      id: node.id,
      key: node.key,
      title: node.title,
      type: node.type,
    };
  });
  nodes.forEach((item) => {
    item.jobs = item.jobs.sort((a, b) => a.id - b.id);
  });
}

function useJobData(id) {
  return useRequest(
    {
      resource: 'jobs',
      action: 'get',
      params: {
        filterByTk: id,
      },
    },
    {
      cacheKey: `job-${id}`,
    },
  );
}

type JobModalContextValue = {
  jobData: Record<string, unknown>;
  loading: boolean;
};

const JobModalContext = createContext<JobModalContextValue>({
  jobData: {},
  loading: false,
});

function useJobModalContext() {
  return useContext(JobModalContext);
}

function JobResult(props) {
  const { jobData, loading } = useJobModalContext();
  if (loading) {
    return <Spin />;
  }
  const result = get(jobData, 'result');
  return <Input.JSON {...props} value={result} disabled />;
}

function JobLog() {
  const { jobData, loading } = useJobModalContext();
  if (loading) {
    return null;
  }
  const log = get(jobData, 'log');
  return <LogCollapse value={log} />;
}

function JobModalContent({ job, setViewJob }) {
  const { instructions } = usePlugin(WorkflowPlugin);
  const compile = useCompile();
  const { styles } = useStyles();

  const { data, loading } = useJobData(job.id);
  const latestJob = get(data, 'data') ?? job;
  const { node = {} } = job ?? {};
  const instruction = instructions.get(node.type);
  const jobModalContextValue = useMemo(
    () => ({
      jobData: latestJob,
      loading,
    }),
    [latestJob, loading],
  );

  return (
    <ActionContextProvider value={{ visible: Boolean(job), setVisible: setViewJob }}>
      <JobModalContext.Provider value={jobModalContextValue}>
        <SchemaComponent
          components={{
            JobResult,
            JobLog,
          }}
          schema={{
            type: 'void',
            properties: {
              [`${latestJob.id}-${latestJob.updatedAt}-modal`]: {
                type: 'void',
                'x-decorator': 'Form',
                'x-decorator-props': {
                  initialValue: {
                    ...job,
                    ...latestJob,
                    node,
                  },
                },
                'x-component': 'Action.Modal',
                title: (
                  <div className={styles.nodeTitleClass}>
                    <Tag>{compile(instruction?.title)}</Tag>
                    <strong>{node.title}</strong>
                    <span className="workflow-node-id">#{node.id}</span>
                  </div>
                ),
                properties: {
                  status: {
                    type: 'number',
                    title: `{{t("Status", { ns: "${NAMESPACE}" })}}`,
                    'x-decorator': 'FormItem',
                    'x-component': 'Select',
                    enum: JobStatusOptions,
                    'x-read-pretty': true,
                  },
                  updatedAt: {
                    type: 'string',
                    title: `{{t("Executed at", { ns: "${NAMESPACE}" })}}`,
                    'x-decorator': 'FormItem',
                    'x-component': 'DatePicker',
                    'x-component-props': {
                      showTime: true,
                    },
                    'x-read-pretty': true,
                  },
                  result: {
                    type: 'object',
                    title: `{{t("Node result", { ns: "${NAMESPACE}" })}}`,
                    'x-decorator': 'FormItem',
                    'x-component': 'JobResult',
                    'x-component-props': {
                      className: styles.nodeJobResultClass,
                      autoSize: {
                        minRows: 4,
                        maxRows: 32,
                      },
                    },
                  },
                  log: {
                    type: 'string',
                    'x-component': 'JobLog',
                  },
                },
              },
            },
          }}
        />
      </JobModalContext.Provider>
    </ActionContextProvider>
  );
}

function JobModal() {
  const { viewJob: job, setViewJob } = useFlowContext();

  if (!job) {
    return null;
  }

  return <JobModalContent job={job} setViewJob={setViewJob} />;
}

function ExecutionsDropdown(props) {
  const { execution } = useFlowContext();
  const apiClient = useAPIClient();
  const navigate = useNavigate();
  const { styles } = useStyles();
  const { refresh } = useResourceActionContext();
  const [executionsBefore, setExecutionsBefore] = useState([]);
  const [executionsAfter, setExecutionsAfter] = useState([]);
  const [loadedBeforeById, setLoadedBeforeById] = useState(null);
  const [loadedAfterById, setLoadedAfterById] = useState(null);
  const [lastLoadedAt, setLastLoadedAt] = useState(null);

  const loadPrevAndNext = useCallback(
    (visible) => {
      if (!execution || !visible) {
        return;
      }

      if (loadedBeforeById !== execution.id) {
        apiClient
          .resource('executions')
          .list({
            filter: {
              key: execution.key,
              id: {
                $lt: execution.id,
              },
            },
            sort: '-id',
            pageSize: 10,
            paginate: false,
            fields: ['id', 'status', 'createdAt'],
          })
          .then(({ data }) => {
            setLoadedBeforeById(execution.id);
            setExecutionsBefore(data.data);
          })
          .catch(() => {});
      }

      if (
        loadedAfterById !== execution.id ||
        (lastLoadedAt && Date.now() - Number(lastLoadedAt) > 60_000 && executionsAfter.length < 10)
      ) {
        apiClient
          .resource('executions')
          .list({
            filter: {
              key: execution.key,
              id: {
                $gt: execution.id,
              },
            },
            sort: 'id',
            pageSize: 10,
            paginate: false,
            fields: ['id', 'status', 'createdAt'],
          })
          .then(({ data }) => {
            setLoadedAfterById(execution.id);
            setLastLoadedAt(Date.now());
            setExecutionsAfter(data.data.reverse());
          })
          .catch(() => {});
      }
    },
    [execution, loadedBeforeById, loadedAfterById, lastLoadedAt, executionsAfter.length, apiClient],
  );

  const onClick = useCallback(
    ({ key }) => {
      if (key != execution.id) {
        navigate(getWorkflowExecutionsPath(key));
      }
    },
    [execution.id, navigate],
  );

  return execution ? (
    <Space>
      <Dropdown
        onOpenChange={loadPrevAndNext}
        menu={{
          onClick,
          defaultSelectedKeys: [`${execution.id}`],
          className: cx(styles.dropdownClass, styles.executionsDropdownRowClass),
          items: [...executionsAfter, execution, ...executionsBefore].map((item) => {
            return {
              key: item.id,
              label: (
                <>
                  <span className="id">{`#${item.id}`}</span>
                  <time>{str2moment(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}</time>
                </>
              ),
              icon: (
                <span>
                  <StatusButton statusMap={ExecutionStatusOptionsMap} status={item.status} />
                </span>
              ),
            };
          }),
        }}
      >
        <Space>
          <strong>{`#${execution.id}`}</strong>
          <DownOutlined />
        </Space>
      </Dropdown>
      <Button type="link" size="small" icon={<ReloadOutlined />} onClick={refresh} />
    </Space>
  ) : null;
}

export function ExecutionCanvas() {
  const { t } = useTranslation();
  const compile = useCompile();
  const { data, loading, refresh } = useResourceActionContext();
  const { setTitle } = useDocumentTitle();
  const [viewJob, setViewJob] = useState(null);
  const app = useApp();
  const apiClient = useAPIClient();
  useEffect(() => {
    const { workflow } = data?.data ?? {};
    setTitle?.(`${workflow?.title ? `${workflow.title} - ` : ''}${lang('Execution history')}`);
  }, [data?.data, setTitle]);

  const onCancel = useCallback(() => {
    Modal.confirm({
      title: lang('Cancel the execution'),
      icon: <ExclamationCircleFilled />,
      content: lang('Are you sure you want to cancel the execution?'),
      onOk: () => {
        apiClient
          .resource('executions')
          .cancel({
            filterByTk: data?.data.id,
          })
          .then(() => {
            message.success(t('Operation succeeded'));
            refresh();
          })
          .catch((response) => {
            console.error(response.data.error);
          });
      },
    });
  }, [apiClient, data?.data.id, refresh, t]);

  const onBack = useCallback(() => {
    history.back();
  }, []);

  if (!data?.data) {
    if (loading) {
      return <Spin />;
    }
    return <Result status="404" title="Not found" />;
  }

  const { jobs = [], workflow, ...execution } = data?.data ?? {};
  const { nodes = [] } = workflow || {};

  linkNodes(nodes);
  attachJobs(nodes, jobs);

  const entry = nodes.find((item) => !item.upstream);

  const statusOption = ExecutionStatusOptionsMap[execution.status];

  return workflow ? (
    <FlowContext.Provider
      value={{
        workflow: workflow.type ? workflow : null,
        nodes,
        execution,
        viewJob,
        setViewJob,
      }}
    >
      <div className="workflow-toolbar">
        <header>
          <Breadcrumb
            items={[
              { title: <Link to={app.pluginSettingsManager.getRoutePath('workflow')}>{lang('Workflow')}</Link> },
              {
                title: (
                  <Tooltip title={`Key: ${workflow.key}`}>
                    <Link to={getWorkflowDetailPath(workflow.id)}>{workflow.title}</Link>
                  </Tooltip>
                ),
              },
              { title: <ExecutionsDropdown /> },
            ]}
          />
        </header>
        <aside>
          <Tag color={statusOption.color}>
            <Space>
              {compile(statusOption.label)}
              {execution.reason ? (
                <Tooltip
                  title={compile(ExecutionReasonOptionsMap[execution.reason]?.label ?? execution.reason)}
                  placement="bottom"
                >
                  <QuestionCircleOutlined />
                </Tooltip>
              ) : null}
            </Space>
          </Tag>
          {execution.status ? null : (
            <Tooltip title={lang('Cancel the execution')}>
              <Button type="link" danger onClick={onCancel} shape="circle" size="small" icon={<StopOutlined />} />
            </Tooltip>
          )}
          <time>{str2moment(execution.updatedAt).format('YYYY-MM-DD HH:mm:ss')}</time>
        </aside>
      </div>
      <CanvasContent entry={entry} />
      <JobModal />
    </FlowContext.Provider>
  ) : (
    <Result
      status="404"
      title={lang('Not found')}
      subTitle={lang('Workflow of execution is not existed')}
      extra={<Button onClick={onBack}>{lang('Go back')}</Button>}
    />
  );
}
