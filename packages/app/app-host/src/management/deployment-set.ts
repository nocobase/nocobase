import path from 'node:path';
import { HostManagementError } from './scopes.ts';
import type {
  HostDeploymentSet,
  HostDeploymentSpec,
  HostRejectedDeployment,
} from './types.ts';

export type DeploymentIssue = Pick<
  HostRejectedDeployment,
  'errorCode' | 'error' | 'field'
>;

function invalidSpec(error: string, field?: string): DeploymentIssue {
  return {
    errorCode: 'DEPLOYMENT_SPEC_INVALID',
    error,
    ...(field && { field }),
  };
}

function display(value: unknown, partial: boolean): string {
  return partial && typeof value === 'object' && value !== null
    ? typeof value
    : String(value);
}

export function validateSetEnvelope(
  deploymentSet: HostDeploymentSet,
  partial: boolean,
): void {
  const fail = (message: string): never => {
    throw partial
      ? new HostManagementError(message, 'DEPLOYMENT_SET_INVALID')
      : new Error(message);
  };
  if (
    !deploymentSet ||
    typeof deploymentSet !== 'object' ||
    (partial && Array.isArray(deploymentSet))
  ) {
    fail('Deployment set must be an object');
  }
  if (
    !Number.isSafeInteger(deploymentSet.revision) ||
    deploymentSet.revision < 1
  ) {
    fail('Deployment set revision must be a positive safe integer');
  }
  if (!Array.isArray(deploymentSet.deployments)) {
    fail('Deployment set deployments must be an array');
  }
}

export function validateDeploymentSet(deploymentSet: HostDeploymentSet): void {
  validateSetEnvelope(deploymentSet, false);
  const deploymentIds = new Set<string>();
  const appIds = new Set<string>();
  const basePaths = new Set<string>();
  for (const spec of deploymentSet.deployments) {
    assertValid(specIssue(spec, false));
    if (deploymentIds.has(spec.id)) {
      throw new Error(`Duplicate deployment ID "${spec.id}"`);
    }
    if (appIds.has(spec.appId)) {
      throw new Error(`Duplicate app ID "${spec.appId}"`);
    }
    deploymentIds.add(spec.id);
    appIds.add(spec.appId);
    assertValid(routeIssue(spec, basePathOf(spec), false));
    const basePath = basePathOf(spec);
    if (basePaths.has(basePath)) {
      throw new Error(`Duplicate deployment base path "${basePath}"`);
    }
    basePaths.add(basePath);
  }
}

function assertValid(issue: DeploymentIssue | undefined): void {
  if (issue) throw new Error(issue.error);
}

function specIssue(
  spec: HostDeploymentSpec,
  partial: boolean,
): DeploymentIssue | undefined {
  if (!spec || (partial && Array.isArray(spec)) || typeof spec !== 'object') {
    return invalidSpec('Deployment must be an object');
  }
  if (partial && typeof spec.id !== 'string')
    return invalidSpec('Invalid deployment ID', 'id');
  if (!/^[a-zA-Z0-9._-]+$/.test(spec.id)) {
    return invalidSpec(`Invalid deployment ID "${spec.id}"`, 'id');
  }
  if (partial && typeof spec.appId !== 'string')
    return invalidSpec('Invalid app ID', 'appId');
  if (!/^[a-zA-Z0-9_-]+$/.test(spec.appId)) {
    return invalidSpec(`Invalid app ID "${spec.appId}"`, 'appId');
  }
  if (spec.desiredState !== 'running' && spec.desiredState !== 'stopped') {
    return invalidSpec(
      `Invalid desired state "${display(spec.desiredState, partial)}" for deployment "${spec.id}"`,
      'desiredState',
    );
  }
  if (spec.backend !== 'in-process' && spec.backend !== 'external-service') {
    return invalidSpec(
      `App backend "${display(spec.backend, partial)}" is not supported by this host version`,
      'backend',
    );
  }
  if (
    spec.hostname !== undefined &&
    (typeof spec.hostname !== 'string' ||
      !/^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/i.test(spec.hostname))
  ) {
    return invalidSpec(
      `Invalid host name "${display(spec.hostname, partial)}" for deployment "${spec.id}"`,
      'hostname',
    );
  }
  if (
    spec.activation !== undefined &&
    spec.activation !== 'lazy' &&
    spec.activation !== 'eager'
  ) {
    return invalidSpec(
      `Invalid activation policy "${display(spec.activation, partial)}" for deployment "${spec.id}"`,
      'activation',
    );
  }
  for (const field of ['idleStopMs', 'dormantAfterMs'] as const) {
    const value = spec[field];
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 0)) {
      return invalidSpec(
        `Invalid ${field} "${display(value, partial)}" for deployment "${spec.id}"`,
        field,
      );
    }
  }
  const restartPolicy = (
    spec as HostDeploymentSpec & { restartPolicy?: unknown }
  ).restartPolicy;
  if (restartPolicy !== undefined) {
    return invalidSpec(
      `Restart policy is not supported by the in-process backend for deployment "${spec.id}"`,
      'restartPolicy',
    );
  }
  if (
    !spec.artifact ||
    typeof spec.artifact !== 'object' ||
    typeof spec.artifact.key !== 'string' ||
    typeof spec.artifact.appId !== 'string' ||
    typeof spec.artifact.version !== 'string' ||
    typeof spec.artifact.checksum !== 'string'
  ) {
    return invalidSpec(
      `Invalid artifact reference for deployment "${spec.id}"`,
      'artifact',
    );
  }
  if (spec.env !== undefined) {
    if (
      !spec.env ||
      typeof spec.env !== 'object' ||
      Array.isArray(spec.env) ||
      Object.entries(spec.env).some(
        ([key, value]) =>
          !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || typeof value !== 'string',
      )
    ) {
      // Names only: values may be secrets.
      return invalidSpec(
        `Invalid environment for deployment "${spec.id}"`,
        'env',
      );
    }
  }
  if (spec.config !== undefined) {
    if (
      !spec.config ||
      typeof spec.config !== 'object' ||
      spec.config.provider !== 'file' ||
      (partial &&
        spec.config.content !== undefined &&
        typeof spec.config.content !== 'string') ||
      (partial &&
        spec.config.revision !== undefined &&
        typeof spec.config.revision !== 'string') ||
      (spec.config.path !== undefined &&
        (typeof spec.config.path !== 'string' ||
          !path.isAbsolute(spec.config.path)))
    ) {
      return invalidSpec(
        `Invalid file config for deployment "${spec.id}"`,
        'config',
      );
    }
  }
}

function basePathOf(spec: HostDeploymentSpec): string {
  return spec.basePath ?? `/${spec.appId}`;
}

function routeIssue(
  spec: HostDeploymentSpec,
  basePath: string,
  partial: boolean,
): DeploymentIssue | undefined {
  if (spec.artifact.appId !== spec.appId) {
    return {
      errorCode: 'ARTIFACT_APP_MISMATCH',
      error: `Deployment "${spec.id}" artifact app ID must match "${spec.appId}"`,
    };
  }
  if (
    partial &&
    spec.basePath !== undefined &&
    typeof spec.basePath !== 'string'
  ) {
    return invalidSpec('Invalid deployment base path', 'basePath');
  }
  if (
    !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(basePath) ||
    basePath.startsWith('/__')
  ) {
    return invalidSpec(
      `Invalid deployment base path "${basePath}"`,
      'basePath',
    );
  }
}

/** Ignore the restore-only option when comparing apply requests by revision. */
export function deploymentSetPayload(
  set: HostDeploymentSet,
  restoring: boolean,
): string {
  if (restoring || !Object.hasOwn(set, 'partial')) return JSON.stringify(set);
  const { partial: _partial, ...payload } = set;
  return JSON.stringify(payload);
}

export function filterDeployments(
  specs: HostDeploymentSpec[],
  check: (spec: HostDeploymentSpec) => DeploymentIssue | undefined,
): { deployments: HostDeploymentSpec[]; rejected: HostRejectedDeployment[] } {
  const fields = ['id', 'appId', 'basePath'] as const;
  const byField = {
    id: new Map<string, number>(),
    appId: new Map<string, number>(),
    basePath: new Map<string, number>(),
  };
  const items = Array.from(specs, (spec, index) => {
    const appId = typeof spec?.appId === 'string' ? spec.appId : null;
    const id = typeof spec?.id === 'string' ? spec.id : null;
    const basePath =
      spec?.basePath === undefined && appId !== null
        ? `/${appId}`
        : (spec?.basePath ?? null);
    const keys = { id, appId, basePath };
    for (const field of fields) {
      const key = keys[field];
      if (typeof key === 'string') {
        const counts = byField[field];
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return { spec, index, keys };
  });
  const deployments: HostDeploymentSpec[] = [];
  const rejected: HostRejectedDeployment[] = [];
  for (const { spec, index, keys } of items) {
    const field = fields.find((field) => {
      const key = keys[field];
      return key !== null && (byField[field].get(key) ?? 0) > 1;
    });
    const issue =
      specIssue(spec, true) ??
      routeIssue(spec, basePathOf(spec), true) ??
      (field
        ? {
            errorCode: 'DEPLOYMENT_DUPLICATE' as const,
            field,
            error: `Duplicate deployment ${field} "${keys[field]}"`,
          }
        : check(spec));
    if (issue) {
      rejected.push({
        index,
        appId: keys.appId,
        deploymentId: keys.id,
        ...issue,
      });
    } else {
      deployments.push(spec);
    }
  }
  return { deployments, rejected };
}

export function rejectedIdentities(rejected: HostRejectedDeployment[]): {
  appIds: Set<string | null>;
  deploymentIds: Set<string | null>;
} {
  return {
    appIds: new Set(rejected.map((item) => item.appId)),
    deploymentIds: new Set(rejected.map((item) => item.deploymentId)),
  };
}
