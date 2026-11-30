/**
 * Agents that answer through a model service rather than a runner (`GET /api/agents?include=online`): a name,
 * instructions, a model, what they may do and which skills they read. One is built in (`ONLINE_AGENT_ID`): the online
 * agent conversations always had. It may be renamed and given another model, and restored to its defaults, never
 * deleted.
 */

/** The built-in agent's id: the one conversations and chat preferences have always named for the online agent. */
export const ONLINE_AGENT_ID = 'online';

/** The built-in agent's name until someone renames it. */
export const ONLINE_AGENT_DEFAULT_NAME = 'Assistant';

/** What an agent answering through a model service may do in a conversation. */
export interface OnlineAgentCapabilities {
  /** Search the web, where its model supports it. */
  readonly webSearch: boolean;
  /** Read files people attach. */
  readonly attachments: boolean;
  /** Read and change the application's data through its tools, within what the person chatting may do. */
  readonly appData: boolean;
}

export const DEFAULT_ONLINE_AGENT_CAPABILITIES: OnlineAgentCapabilities = {
  webSearch: false,
  attachments: true,
  appData: true,
};

/** The fields an agent answering through a model service has beyond every agent's. */
export interface OnlineAgentFields {
  /** The model service it calls; null with `model` for the default chat model. */
  readonly modelService?: string | null;
  readonly capabilities?: OnlineAgentCapabilities;
  /** The skills it reads, by id. */
  readonly skillIds?: readonly string[];
  /** The built-in agent: it may be renamed and given another model, never deleted. */
  readonly builtIn?: boolean;
}

export interface OnlineAgent {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly instructions: string | null;
  readonly modelService: string | null;
  readonly model: string | null;
  readonly capabilities: OnlineAgentCapabilities;
  readonly skillIds: readonly string[];
  readonly chatRoles: readonly string[] | null;
  readonly builtIn: boolean;
  readonly enabled: boolean;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** `POST /api/agents`: a new agent answering through a model service. */
export interface OnlineAgentInput {
  readonly name: string;
  readonly description?: string | null;
  readonly instructions?: string | null;
  readonly modelService?: string | null;
  readonly model?: string | null;
  readonly capabilities?: Partial<OnlineAgentCapabilities>;
  readonly skillIds?: readonly string[];
  readonly chatRoles?: readonly string[] | null;
  readonly enabled?: boolean;
}

/** `GET /api/agents/:agentId/activity`: what an agent answering through a model service did over a period. */
export interface OnlineAgentActivity {
  readonly from: string;
  readonly to: string;
  readonly conversations: number;
  readonly members: number;
  /** More conversations fell in the period than the server reads: the counts are of the latest ones. */
  readonly capped: boolean;
  readonly inputTokens: number;
  readonly outputTokens: number;
  /** Per currency; null when no turn of it had a price. */
  readonly cost: Readonly<Record<string, number>> | null;
  /** The latest conversations, title only; only for who manages agents. */
  readonly recent?: readonly {
    readonly id: string;
    readonly title: string | null;
    readonly userId: string;
    readonly userName: string | null;
    readonly lastMessageAt: string;
  }[];
}
