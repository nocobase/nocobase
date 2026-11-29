/**
 * Which coding tools are installed on this machine, whether or not the application enabled them: only whether each
 * tool's program can be found, the way a shell would find it. Nothing is started, signed in to or asked for models;
 * the full detection (`ToolCapabilitiesCache`) stays limited to the enabled tools.
 */
import os from 'node:os';
import path from 'node:path';

import { findProgram } from '@nocobase/acp-bridge';
import { AGENTS } from '@nocobase/acp-bridge/catalog';
import {
  AGENT_TOOLS,
  NATIVE_AGENT_TOOLS,
  type AgentTool,
} from '@nocobase/agent-protocol';

interface Candidate {
  readonly command: string;
  readonly dirs: readonly string[];
}

/** The programs whose presence means `tool` is installed: the agent itself, never only an adapter fetched on demand. */
export function toolPrograms(tool: AgentTool): Candidate[] {
  const spec = AGENTS.find((agent) => agent.id === tool);
  const candidates: Candidate[] = (spec?.launchers ?? []).map((launcher) =>
    launcher.requires
      ? { command: launcher.requires, dirs: [] }
      : { command: launcher.command, dirs: launcher.dirs ?? [] },
  );
  if ((NATIVE_AGENT_TOOLS as readonly string[]).includes(tool))
    candidates.unshift({ command: tool, dirs: [] });
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = `${candidate.command}\0${candidate.dirs.join('\0')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** The known coding tools whose program is found in `env`, in the protocol's order. */
export async function detectInstalledTools(
  env: NodeJS.ProcessEnv,
  platform: NodeJS.Platform = process.platform,
  find: typeof findProgram = findProgram,
): Promise<AgentTool[]> {
  const home = env.HOME ?? env.USERPROFILE ?? os.homedir();
  const expand = (dir: string) =>
    dir.startsWith('~/') ? path.join(home, dir.slice(2)) : dir;
  const found = await Promise.all(
    AGENT_TOOLS.map(async (tool) => {
      for (const candidate of toolPrograms(tool)) {
        if (
          (await find(
            candidate.command,
            candidate.dirs.map(expand),
            env,
            platform,
          )) !== undefined
        )
          return true;
      }
      return false;
    }),
  );
  return AGENT_TOOLS.filter((_, index) => found[index]);
}

/** How long one look is reused: it reads a few directories per tool, so heartbeats need not repeat it every time. */
export const INSTALLED_TOOLS_TTL_MS: number = 5 * 60_000;

/** One cached look per environment digest, refreshed after `INSTALLED_TOOLS_TTL_MS`. */
export class InstalledToolsCache {
  private entry?: {
    key: string;
    at: number;
    tools: Promise<AgentTool[] | undefined>;
  };

  private readonly detect: (env: NodeJS.ProcessEnv) => Promise<AgentTool[]>;
  private readonly now: () => number;

  constructor(
    detect: (
      env: NodeJS.ProcessEnv,
    ) => Promise<AgentTool[]> = detectInstalledTools,
    now: () => number = Date.now,
  ) {
    this.detect = detect;
    this.now = now;
  }

  /** The tools found, or undefined when the look failed: the report then leaves the field out, as an older runner does. */
  get(key: string, env: NodeJS.ProcessEnv): Promise<AgentTool[] | undefined> {
    const entry = this.entry;
    if (
      entry !== undefined &&
      entry.key === key &&
      this.now() - entry.at < INSTALLED_TOOLS_TTL_MS
    )
      return entry.tools;
    // A failed look never fails the heartbeat; the next look tries again.
    const tools = this.detect(env).catch(() => undefined);
    this.entry = { key, at: this.now(), tools };
    return tools;
  }
}
