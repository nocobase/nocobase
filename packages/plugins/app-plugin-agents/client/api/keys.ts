import type { UsageQuery } from '../../shared/reports.js';

/** Query keys of this plugin's cache, all under `['agents']`. */
export const agentsKeys: {
  readonly available: readonly ['agents', 'available'];
  readonly chatAgents: readonly ['agents', 'chat', 'agents'];
  readonly runner: (
    id: string,
  ) => readonly ['agents', 'runners', 'detail', string];
  readonly all: readonly ['agents'];
  readonly agents: readonly ['agents', 'agents'];
  readonly configStatus: readonly ['agents', 'config-status'];
  readonly configExport: readonly ['agents', 'config-export'];
  readonly agentNames: readonly ['agents', 'agent-names'];
  readonly agent: (agentId: string) => readonly ['agents', 'agent', string];
  readonly agentHistory: (
    agentId: string,
  ) => readonly ['agents', 'agent-history', string];
  readonly users: readonly ['agents', 'users'];
  readonly agentReach: (
    agentId: string,
    userId: string,
  ) => readonly ['agents', 'agent-reach', string, string];
  readonly models: readonly ['agents', 'models'];
  readonly services: readonly ['agents', 'services'];
  readonly modelProviders: readonly ['agents', 'model-providers'];
  readonly chatRoles: readonly ['agents', 'chat-roles'];
  readonly prices: readonly ['agents', 'prices'];
  readonly providerModels: (
    service: string,
  ) => readonly ['agents', 'provider-models', string];
  readonly vocabulary: readonly ['agents', 'vocabulary'];
  readonly usage: (
    query: UsageQuery,
  ) => readonly ['agents', 'usage', UsageQuery];
  readonly usageGroups: (
    from: string,
    to: string,
  ) => readonly ['agents', 'usage', 'groups', string, string];
  readonly modelUsage: (
    from: string,
    to: string,
  ) => readonly ['agents', 'usage', 'models', string, string];
  readonly runners: readonly ['agents', 'runners'];
  readonly runnerRuns: (
    runnerId: string,
  ) => readonly ['agents', 'runners', 'runs', string];
  readonly variables: (
    scope: string,
    scopeId: string,
  ) => readonly ['agents', 'variables', string, string];
  readonly variableAudits: (
    scope: string,
    scopeId: string,
  ) => readonly ['agents', 'variable-audits', string, string];
  readonly skills: readonly ['agents', 'skills'];
  readonly skill: (skillId: string) => readonly ['agents', 'skill', string];
  readonly skillVersions: (
    skillId: string,
  ) => readonly ['agents', 'skill-versions', string];
  readonly scopeSkills: (
    scope: string,
    scopeId: string,
  ) => readonly ['agents', 'scope-skills', string, string];
  readonly runs: (
    subjectKind: string,
    subjectId: string,
  ) => readonly ['agents', 'runs', string, string];
  readonly run: (runId: string) => readonly ['agents', 'run', string];
  readonly runBrief: (
    runId: string,
  ) => readonly ['agents', 'run-brief', string];
  readonly job: (jobId: string) => readonly ['agents', 'job', string];
  readonly briefPreview: (
    agentId: string,
    scenario: string | null,
  ) => readonly ['agents', 'brief-preview', string, string | null];
  /** Prefix shared by every available-models query, to invalidate groups and rows together after a change. */
  readonly availableModelsAll: readonly ['agents', 'available-models'];
  readonly availableModelGroups: (
    q: string,
    status: string,
  ) => readonly ['agents', 'available-models', 'groups', string, string];
  readonly availableModelRows: (
    tool: string,
    q: string,
    status: string,
  ) => readonly ['agents', 'available-models', 'rows', string, string, string];
} = {
  available: ['agents', 'available'],
  chatAgents: ['agents', 'chat', 'agents'],
  runner: (id) => ['agents', 'runners', 'detail', id],
  all: ['agents'],
  agents: ['agents', 'agents'],
  configStatus: ['agents', 'config-status'],
  configExport: ['agents', 'config-export'],
  agentNames: ['agents', 'agent-names'],
  agent: (agentId) => ['agents', 'agent', agentId],
  agentHistory: (agentId) => ['agents', 'agent-history', agentId],
  users: ['agents', 'users'],
  agentReach: (agentId, userId) => ['agents', 'agent-reach', agentId, userId],
  models: ['agents', 'models'],
  services: ['agents', 'services'],
  modelProviders: ['agents', 'model-providers'],
  chatRoles: ['agents', 'chat-roles'],
  prices: ['agents', 'prices'],
  providerModels: (service) => ['agents', 'provider-models', service],
  vocabulary: ['agents', 'vocabulary'],
  usage: (query) => ['agents', 'usage', query],
  usageGroups: (from, to) => ['agents', 'usage', 'groups', from, to],
  modelUsage: (from, to) => ['agents', 'usage', 'models', from, to],
  runners: ['agents', 'runners'],
  runnerRuns: (runnerId) => ['agents', 'runners', 'runs', runnerId],
  variables: (scope, scopeId) => ['agents', 'variables', scope, scopeId],
  variableAudits: (scope, scopeId) => [
    'agents',
    'variable-audits',
    scope,
    scopeId,
  ],
  skills: ['agents', 'skills'],
  skill: (skillId) => ['agents', 'skill', skillId],
  skillVersions: (skillId) => ['agents', 'skill-versions', skillId],
  scopeSkills: (scope, scopeId) => ['agents', 'scope-skills', scope, scopeId],
  runs: (subjectKind, subjectId) => ['agents', 'runs', subjectKind, subjectId],
  run: (runId) => ['agents', 'run', runId],
  runBrief: (runId) => ['agents', 'run-brief', runId],
  job: (jobId) => ['agents', 'job', jobId],
  briefPreview: (agentId, scenario) => [
    'agents',
    'brief-preview',
    agentId,
    scenario,
  ],
  availableModelsAll: ['agents', 'available-models'],
  availableModelGroups: (q, status) => [
    'agents',
    'available-models',
    'groups',
    q,
    status,
  ],
  availableModelRows: (tool, q, status) => [
    'agents',
    'available-models',
    'rows',
    tool,
    q,
    status,
  ],
};
