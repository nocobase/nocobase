/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Spin } from 'antd';
import type { ToolsOptions, ToolsRegistration } from '@nocobase/client-v2';
import { formFillerTool } from '../form-filler/tools';
import {
  getCodeSnippetTool,
  getContextApisTool,
  getContextEnvsTool,
  getContextVarsTool,
  lintAndTestJSTool,
  listCodeSnippetTool,
  patchJSCodeTool,
  readJSCodeTool,
  writeJSCodeTool,
} from './ai-coding';
import { vizRunQueryTool, vizSwitchModesTool } from './data-visualization';
import { BusinessReportCard } from './BusinessReportCard';
import { ChartGeneratorCard } from './ChartGeneratorCard';
import { CodeToolCard } from './CodeToolCard';
import { SubAgentDispatchCard } from './SubAgentDispatchCard';
import { SuggestionsOptionsCard } from './SuggestionsOptionsCard';
import { WorkflowTaskOutputCard } from './WorkflowTaskOutputCard';
import { executeFrontendTool, loadFrontendTool } from '../frontend-tools';

export { ChartGeneratorCard } from './ChartGeneratorCard';
export { SubAgentDispatchCard } from './SubAgentDispatchCard';
export { SuggestionsOptionsCard } from './SuggestionsOptionsCard';
export { BusinessReportCard } from './BusinessReportCard';
export { CodeToolCard } from './CodeToolCard';
export { WorkflowTaskOutputCard } from './WorkflowTaskOutputCard';

type ToolModalOptions = NonNullable<NonNullable<ToolsOptions['ui']>['modal']>;
type ToolModalComponent = NonNullable<ToolModalOptions['Component']>;
type ToolModalComponentProps = React.ComponentProps<ToolModalComponent>;
type ToolModalFooter = NonNullable<ToolModalOptions['footer']>;
type ToolModalFooterProps = React.ComponentProps<ToolModalFooter>;

const lazyFallback = React.createElement(Spin, { size: 'small' });

const LazyBusinessReportModal = React.lazy(async () => {
  const { BusinessReportModal } = await import('./BusinessReportModal');
  return { default: BusinessReportModal as React.ComponentType<ToolModalComponentProps> };
});

const LazyBusinessReportModalFooter = React.lazy(async () => {
  const { BusinessReportModalFooter } = await import('./BusinessReportModal');
  return { default: BusinessReportModalFooter as React.ComponentType<ToolModalFooterProps> };
});

export const BusinessReportModal: ToolModalComponent = (props) =>
  React.createElement(React.Suspense, { fallback: lazyFallback }, React.createElement(LazyBusinessReportModal, props));

export const BusinessReportModalFooter: ToolModalFooter = (props) =>
  React.createElement(
    React.Suspense,
    { fallback: lazyFallback },
    React.createElement(LazyBusinessReportModalFooter, props),
  );

BusinessReportModal.displayName = 'LazyBusinessReportModal';
BusinessReportModalFooter.displayName = 'LazyBusinessReportModalFooter';

export const chartGeneratorTool: [string, ToolsOptions] = [
  'chartGenerator',
  {
    ui: {
      card: ChartGeneratorCard,
    },
  },
];

export const businessReportGeneratorTool: [string, ToolsOptions] = [
  'businessReportGenerator',
  {
    ui: {
      card: BusinessReportCard,
      modal: {
        title: 'Business analysis report',
        hideOkButton: true,
        props: {
          width: '92%',
          styles: {
            body: {
              height: 'calc(100vh - 240px)',
              maxHeight: 'calc(100vh - 240px)',
              overflow: 'hidden',
              paddingTop: 16,
              paddingBottom: 0,
            },
          },
        },
        footer: BusinessReportModalFooter,
        Component: BusinessReportModal,
      },
    },
  },
];

export const suggestionsTool: [string, ToolsOptions] = [
  'suggestions',
  {
    ui: {
      card: SuggestionsOptionsCard,
    },
  },
];

export const dispatchSubAgentTaskTool: [string, ToolsOptions] = [
  'dispatch-sub-agent-task',
  {
    ui: {
      card: SubAgentDispatchCard,
    },
  },
];

export const aiEmployeeWorkflowTaskOutputTool: [string, ToolsOptions] = [
  'aiEmployeeWorkflowTaskOutput',
  {
    ui: {
      card: WorkflowTaskOutputCard,
    },
  },
];

writeJSCodeTool[1].ui = {
  ...writeJSCodeTool[1].ui,
  card: CodeToolCard,
};

patchJSCodeTool[1].ui = {
  ...patchJSCodeTool[1].ui,
  card: CodeToolCard,
};

export const pluginAIClientV2BuiltinTools: Array<[string, ToolsOptions]> = [
  vizSwitchModesTool,
  vizRunQueryTool,
  formFillerTool,
  chartGeneratorTool,
  businessReportGeneratorTool,
  listCodeSnippetTool,
  getCodeSnippetTool,
  suggestionsTool,
  dispatchSubAgentTaskTool,
  aiEmployeeWorkflowTaskOutputTool,
  getContextApisTool,
  getContextEnvsTool,
  getContextVarsTool,
  readJSCodeTool,
  writeJSCodeTool,
  patchJSCodeTool,
  lintAndTestJSTool,
  loadFrontendTool,
  executeFrontendTool,
];

export const pluginAIClientV2BuiltinToolNames = pluginAIClientV2BuiltinTools.map(([name]) => name);

export function registerPluginAIClientV2BuiltinTools(toolsManager: ToolsRegistration) {
  pluginAIClientV2BuiltinTools.forEach((tool) => {
    toolsManager.registerTools(...tool);
  });
}
