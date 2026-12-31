/**
 * What the agents plugin adds to the person's preferences: "My default chat agent" (`DefaultAgentPreference`), "My
 * reasoning effort" (`EffortPreference`) and where their Coding Agent runs go first (`RunnerPreference`). Each is one
 * preference row; inside a `FieldGroup` the control sits beside its label when there is room. The application places
 * them (for example, `client/pages/account/preferences.tsx`); each brings this plugin's translations and query cache.
 */
import type { ComponentType } from 'react';

import { DefaultAgentPreference as BaseDefaultAgent } from './profile/default-agent.js';
import { EffortPreference as BaseEffort } from './profile/effort-preference.js';
import { RunnerPreference as BaseRunner } from './profile/runner-preference.js';
import { withAgents } from './query.js';

export const DefaultAgentPreference: ComponentType =
  withAgents(BaseDefaultAgent);
export const EffortPreference: ComponentType = withAgents(BaseEffort);
export const RunnerPreference: ComponentType = withAgents(BaseRunner);
