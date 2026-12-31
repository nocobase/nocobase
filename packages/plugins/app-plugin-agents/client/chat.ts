export {
  useDefaultChatAgent,
  type DefaultChatAgent,
} from './chat/default-chat-agent.js';
export { useSetting } from './hooks/use-access.js';
export { useResendMessage } from './chat/use-chat.js';
export type { ResendResult } from './chat/controller.js';
export type { OnlineAgentResendOptions } from '../shared/resend.js';
/**
 * The agents' chat without its UI, for the application that renders one: the UI Library's `agent-chat` block
 * (`shadcn add @nocobase/agent-chat`) is the panel, conversation page, history and launchers built on what is here
 * (the assembling application installs it in `client/extensions/nocobase-agent-chat/`).
 *
 * - `ChatProvider` around the routes: the panel's state, ⌘J / Ctrl+J, `?chat=<id|new|history>` links, page context,
 *   the conversations topic subscription, and optionally `conversationPath`, the application's full-page route of a
 *   conversation; `useChatPanel()` reads it (`available` is false without it);
 * - `chatLinkRoutes(base)`: links under a path the application chooses that open the panel (`<base>`,
 *   `<base>/new`, `<base>/:id`);
 * - for pages: `useChatPanel().openChat(…)`, and `useChatContextSource` / `useChatFilterSource` to tell the panel what
 *   the page shows (the chips above the composer);
 * - `ChatExtensionsContext`: what the application adds among a conversation's messages, and how it words its news;
 * - `resolveChatAgentMode` and the helpers beside it: the two kinds of agent a panel switches between (`online`, Chat
 *   Agents, and `runner`, Coding Agents), and the agent last used for a new conversation;
 * - the data hooks (`useChatAgents`, `useChatModels`, `useConversation`, `useConversationMessages`, `useConversationList`,
 *   `useConsultationIdentity` for current consultation labels without rewriting loaded messages, `useSendMessage`, `useConversationActions`, keyed by `chatKeys`, and `useLiveRunEvents`, `useConversationSources`),
 *   the pure models of the timeline and the context chips, the panel's state helpers, and `ChatPanelScope` /
 *   `useChatPageTracking` for a full-page view.
 *
 * The data hooks read this plugin's cache (`agentsQueryClient()`) whichever `QueryClientProvider` is above them, and
 * `ChatProvider` keeps them current from the realtime topic, so a chat UI needs no `withAgents` wrapper.
 */
import type {
  AppClientRouteComponentLoader,
  AppClientRoutePageDefinition,
} from '@nocobase/app-client/plugins';

export type {
  AppUIData,
  AppUIJson,
  AppUIMessage,
  AppUIMessageMetadata,
  AppUITools,
} from '../shared/online-agent.js';
export { appUIMessageText } from '../shared/online-agent.js';

export {
  AIToolRendererProvider,
  useAIToolRenderer,
  useAIToolLookup,
  getAIToolSourceMessage,
  type AIToolLookup,
  type AIToolPart,
  type AIToolRendererContext,
  type AIToolRendererMap,
  type AIToolRendererProps,
  type AIToolRendererProviderProps,
} from './chat/tool-renderer.js';
export {
  AIFormRegistry,
  AIFormRegistryError,
  type AIFormValues,
  type AIFormFieldType,
  type AIFormField,
  type AIFormOperationContext,
  type AIFormSetResult,
  type AIFormRegistration,
  type AIFormDescriptor,
  type AIFormSnapshot,
  type AIFormRegistrationHandle,
  type AIFormApplyStatus,
  type AIFormApplyResult,
  type AIFormApplyRequest,
} from './chat/form-registry.js';
export {
  AIFormRegistryProvider,
  useAIFormRegistry,
  useAIForm,
  type AIFormRegistryProviderProps,
} from './chat/ai-form.js';
export {
  clonePageUIContext,
  PAGE_UI_CONTEXT_LIMITS,
  type PageUIItem,
  type PageUIContext,
} from '../shared/page-ui-context.js';
export { pageUIContextSchema } from '../shared/page-ui-context-schema.js';
export {
  CHAT_PANEL_ATTRIBUTE,
  CHAT_PANEL_ID,
  ChatPanelScope,
  ChatProvider,
  useChatContextSource,
  useChatUIContextSource,
  useChatFilterSource,
  useChatPageTracking,
  useChatPanel,
  useChatSources,
  type ChatDraft,
  type ChatPageComposer,
  type ChatPageTracking,
  type ChatPanelValue,
  type ChatSourcesValue,
  type OpenChatOptions,
  type OpenScopedChatOptions,
} from './chat/provider.js';
export {
  CHAT_POLL_MS,
  useChatAgents,
  useChatAgentsAvailable,
  useChatModels,
  useConversation,
  useConversationActions,
  useConversationList,
  useConversationMessages,
  useConversationRunners,
  usePreferredEffort,
  useChatAttachments,
  useSendMessage,
  type ChatAttachments,
  type ConversationActions,
  type ConversationListPages,
  type ConversationMessages,
  type SendInput,
} from './chat/use-chat.js';
export { useChatApi } from './chat/use-chat-api.js';
export { useChatRealtime } from './chat/use-chat-realtime.js';
export { ChatApi } from './chat/api.js';
export {
  modelFailureReasons,
  type ModelFailureReason,
  type ModelFailureDetails,
} from '../shared/model-failure.js';
export {
  useConversationModel,
  type ConversationModel,
  type ConversationModelChange,
} from './chat/use-conversation-model.js';
export {
  useConversationSources,
  useLiveRunEvents,
  useRetryCarries,
  useRetryRun,
  useRunToolActivity,
  useSavedToolOutput,
  type ConversationSourceOption,
} from './chat/ui-hooks.js';
export {
  NO_RUN_TOOL_ACTIVITY,
  runToolActivity,
  type RunToolActivity,
  type RunToolCall,
} from './chat/run-tool-activity.js';
/** The kit's agent avatar, names and formatters, for a chat UI that imports this entry alone. */
export {
  AgentAvatar,
  type AgentAvatarSize,
} from './components/agent-avatar.js';
export { useAgentText, type AgentText } from './hooks/use-vocabulary.js';
export { useFormatters, type Formatters } from './lib/format.js';
export { chatKeys } from './chat/keys.js';
/** The cache used by the chat data hooks, for application-owned submission coordinators. */
export { agentsQueryClient } from './query.js';
export {
  ChatExtensionsContext,
  type ChatExtensions,
  type ChatTimelineItem,
  type ChatDataPart,
} from './chat/extensions.js';
export {
  buildPageContext,
  contextChips,
  filterText,
  itemKey,
  uiItemKey,
  snapshotUIContext,
  withCarriedContext,
  type ChatUIContextSource,
  selectionPreview,
  SOURCE_ATTRIBUTE,
  type ChatContextChip,
  type ChatContextFilter,
  type ChatContextInput,
  type ChatContextItem,
  type ChatSelection,
} from './chat/context-model.js';
export {
  chatMessageSegments,
  type ChatMessageSegment,
  type UIMessagePage,
  liveStepsView,
  newConversationAgent,
  noticeText,
  thinkingLevelText,
  stepLineText,
  timelineOrder,
  type LiveStepsView,
  type MessagesAction,
  type MessagesState,
  type NewsNotice,
  type PendingMessage,
  type StepLine,
  type Translate,
} from './chat/message-model.js';
export {
  agentsOfMode,
  CHAT_AGENT_MODES,
  CHAT_LAST_AGENT_STORAGE_KEY,
  chatAgentMode,
  configuredChatModes,
  lastAgentStorageKey,
  ONLINE_AGENT_ID,
  readLastAgent,
  rememberLastAgent,
  resolveChatAgentMode,
  type ChatAgentModeInput,
} from './chat/agent-mode.js';
export {
  CHAT_DOCK_QUERY,
  CHAT_MOBILE_QUERY,
  CHAT_PANEL_MAX_WIDTH,
  CHAT_PANEL_MIN_WIDTH,
  CHAT_PANEL_STORAGE_KEY,
  CHAT_PANEL_WIDTH_STORAGE_KEY,
  CHAT_PARAM,
  chatLinkSearch,
  clampPanelWidth,
  isChatShortcut,
  modifierKeyLabel,
  readPanelState,
  readPanelWidth,
  writePanelWidth,
  type ChatPanelMode,
  type ChatPanelState,
  type ChatPanelView,
  type ChatScopedConversation,
} from './chat/panel-state.js';
export {
  sidePanelTarget,
  useChatPages,
  type ChatPages,
} from './chat/chat-pages.js';

const redirect: AppClientRouteComponentLoader = async () => {
  const [{ default: Redirect }, { withAgents: bind }] = await Promise.all([
    import('./chat/redirect.js'),
    import('./query.js'),
  ]);
  return { default: bind(Redirect) };
};

/**
 * `<base>` (the history), `<base>/new` and `<base>/:conversationId`: links that open the chat panel, under a path the
 * application chooses (`name` prefixes the routes' names).
 */
export function chatLinkRoutes(
  base: string,
  name = 'chat-link',
): readonly AppClientRoutePageDefinition[] {
  return [
    {
      name,
      path: base,
      auth: 'required',
      // Only a redirect: the panel checks what it opens.
      authz: 'skip',
      componentLoader: redirect,
    },
    {
      name: `${name}-conversation`,
      path: `${base}/:conversationId`,
      auth: 'required',
      authz: 'skip',
      componentLoader: redirect,
    },
  ];
}

export {
  useConsultationIdentity,
  type ConsultationIdentity,
} from './chat/consultation-identity.js';

export {
  ChatSubmissions,
  type ChatSubmission,
  type SubmissionInput,
} from './chat/submissions.js';
export {
  ChatController,
  useChatController,
  useChatStream,
} from './chat/controller.js';

export {
  chatFeedback,
  chatIsRunning,
  chatNearBottom,
  type ChatFeedback,
} from './chat/feedback.js';

export { useChatScroll } from './chat/use-chat-scroll.js';

export {
  appUIToolApprovalInputSchema,
  type AppUIToolApprovalInput,
} from '../shared/online-agent.js';

export {
  chatNoticeKind,
  type ChatNoticeKind,
  type ChatNoticeConditions,
} from './chat/notices.js';
export {
  CHAT_THINKING_STORAGE_KEY,
  readThinking,
  rememberThinking,
  shownThinking,
  useThinkingMemory,
} from './chat/thinking.js';
export { AgentSlotOutlet, replaceable } from './ui-slots.js';
export {
  useAgentComponentReplacement,
  useAgentSlot,
  useAssociationKinds,
  usePreferenceSections,
  useRegisteredToolRenderer,
  type AgentComponentName,
  type AgentSlotName,
  type AgentSlotProps,
} from './ui-registry.js';

export {
  CapturingPageDraftContext,
  PageDraftStoreContext,
  RestoredPageDraftContext,
  type DraftSurface,
} from './chat/page-draft.js';
export { AgentsOptionsContext } from './shell/options.js';
export {
  useAssociationOptions,
  ConversationAssociationsProvider,
  type AssociationSectionProps,
  type ConversationAssociationOptions,
  type ConversationAssociationSlot,
} from './chat/associations.js';
export type {
  ConversationLink,
  ConversationLinkTitle,
  ConversationLinkView,
} from '../shared/conversations.js';
