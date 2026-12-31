# UI customization

Set `chatRoutes: false` to omit the chat pages.

The plugin brings its UI when it is registered; customize it in layers, choosing the least that does the job. Each layer keeps what later versions of the plugin bring, except the last.

## 1. Register the plugin

```ts
// client/plugins.ts
import agents from '@nocobase/app-plugin-agents/client';

export default defineClientPlugins([
  // …
  agents(),
]);
```

Register `@nocobase/app-plugin-agents/server` and `/cli` too, and give the server `agents` configuration and a `people` directory (`server/config/agents.ts` and `server/providers/conversation-sharing.ts` in the default template). The App's layout renders `AppLayoutProviders` around the signed-in layout and `AppAsideOutlet` beside `<main>`; the Default template does.

## 2. Options

```ts
agents({
  headerAction: false, // no ✦; the panel still opens from AskAgentButton, ⌘J / Ctrl+J and ?chat= links
  panel: { width: 480, defaultOpen: true },
  chatPath: '/assistant', // the conversation page at /assistant/:conversationId
  icon: SparklesIcon, // from lucide-react: on the header and floating buttons and an empty or missing conversation
});
```

## 3. Extension points

On a business page:

```tsx
import {
  AskAgentButton,
  useAgentContext,
} from '@nocobase/app-plugin-agents/client';

function OrderPage({ order }: { order: Order }) {
  // The panel's context chips; the server resolves `order` through conversations.contextKinds.register('order', …).
  useAgentContext({
    items: [{ kind: 'order', id: order.id, label: order.number }],
  });
  return (
    <AskAgentButton
      prompt='Check this order for problems.'
      context={{ kind: 'order', id: order.id }}
    />
  );
}
```

In client code that runs once (the App's `client/plugins.ts`, or a plugin's client service provider):

```ts
import agents from '@nocobase/app-plugin-agents/client';

agents.toolRenderers.add({ name: 'orders.update', component: OrderChangeCard });
agents.toolRenderers.add({
  name: 'orders.query',
  label: { key: 'Query orders', ns: 'my-plugin' }, // or 'Query orders', or () => t('Query orders')
  summary: (input, output) => `${input.customer} · ${input.period}`,
}); // a step of the process, no card
agents.slots.composerActions.add({ key: 'quote', component: InsertQuote }); // gets { conversationId, agentId, insertText }
agents.slots.messageActions.add({ key: 'pin', component: PinMessage }); // gets { conversationId, message }
agents.slots.messageFooter.add({
  key: 'order-changes',
  scope: 'orders',
  component: OrderChanges,
}); // under a reply once its turn ended, in the `orders` scope; gets { conversationId, message }
agents.slots.emptyState.add({ key: 'tips', component: OrderTips }); // gets { agentId, conversationId, scope, subject, insertText }
agents.slots.emptyState.add({
  key: 'orders',
  scope: 'orders',
  component: OrderIntro,
}); // replaces the introduction in the `orders` scope
agents.preferenceSections.add({ key: 'my-computer', component: MyComputer }); // Personal settings › Agent
```

A page that talks about its business with the online agent calls `useChatPanel().openScopedChat({ scope, subject, uiSources, draft, hideEmptyIntro })` from `@nocobase/app-plugin-agents/client/chat` rather than creating a conversation and calling `openChat`. It keeps the panel's conversation when that conversation is in the same scope and has no message yet, or is about the same `subject` (such as the record's id), otherwise it creates one with `config.scope: [scope]`. Its pinned item, UI sources and draft replace what an earlier open left (an entry without `subject` or `draft` clears them), unlike `openChat`, which adds to them. A message still being sent counts as one. When creating fails the panel stays as it was and the promise rejects; tell the person rather than falling back to `openChat`. Calls wait for a creation in progress, so repeated clicks add at most one conversation. An `emptyState` registration with that `scope` replaces the introduction on the empty conversation, even when `hideEmptyIntro` hides it, and shows nowhere else; registrations without a scope keep showing under the introduction of every empty conversation.

A `messageFooter` component stands under an agent's reply once its turn has ended, once per turn, so it can show what the turn did: `message.metadata.executionId` is the turn, the same id the turn's commands reach the server with as their credential's `id`. With a `scope` it shows only in that scope's conversations. Render nothing for a turn it has nothing to say about.

A tool card gets `AIToolRendererProps` (`toolName`, `part`, `message`, `context` with `approval.respond(approved)` for a call waiting for confirmation) and stands in its own place in the reply. Without a `component`, a registration's `label` (the tool's display name) and `summary(input, output)` (one line about a call; `output` is undefined until it returns) name the tool's calls among the reply's process steps, which fold with its reasoning into one line per group; a tool registered with neither shows its name and opens to its input and output as JSON. A `label` is text, a function called on every render, or `{ key, ns }` translated in the current language; the last two follow a language switch. A tool with a `label` and no `summary` (or one that returns nothing) shows the label alone, never its raw name. A tool registered with a `component` always stands as its own card and never folds into the "Used N tools" group; to have its calls fold into the group once the reply finishes, register only `label` and `summary`. `add` needs at least one of `component`, `label` and `summary`. `AIToolRendererProvider` still works and wins over a registered card. Each `add` returns the function that removes it.

On the server: `actions.provide` (business actions), `conversations.contextKinds.register` (page context kinds) and `models.providers.register` (a model service provider; the Model services reference has an example).

### Conversation details

The server returns a registered kind's optional `title` on each link. Use an i18n key and namespace or a locale map. Resolve the requested IDs in one batch and return a map containing only the records the owner may read.

```ts
conversations.links.registerKind({
  key: 'devices',
  title: { 'en-US': 'Devices', 'zh-CN': '设备' },
  autoLinkFromContext: true,
  resolve: (conn, userId, ids) => readableDeviceViews(conn, userId, ids),
});
```

On the client, register a kind once at startup. The returned function removes that registration. A local provider can override individual settings for one chat tree.

```tsx
import agents from '@nocobase/app-plugin-agents/client';
import { ConversationAssociationsProvider } from '@nocobase/app-plugin-agents/client/chat';
import { Monitor } from 'lucide-react';

const unregister = agents.associations.registerKind('devices', {
  icon: <Monitor />,
  label: { key: 'devices', ns: 'inventory' },
  onOpen(link) {
    if (!canOpenDrawer(link)) return false;
    openDeviceDrawer(link.targetId);
  },
});

function InventoryChat() {
  return (
    <ConversationAssociationsProvider
      slots={{ devices: { label: (t) => t('myDevices') } }}
    >
      <MyConversationPage />
    </ConversationAssociationsProvider>
  );
}
```

A label accepts a string, a translation function or `{ key, ns? }`. A local label wins over a registered label, then the panel tries the server title in the active language and finally the kind key. Set `hidden` to hide the section or supply `render({ conversationId, links, onOpen })` for custom rows. The default rows call `onOpen` on a plain left click. Returning `false` or omitting the handler opens relative paths through React Router. External links, modified clicks and middle clicks keep their native browser behavior.

### Use the panel's default agent outside the panel

Import `useDefaultChatAgent` from `@nocobase/app-plugin-agents/client/chat`. Under the same `ChatProvider`, call `const { agent, agents, loading, remember } = useDefaultChatAgent(picked)` in your launcher. The hook checks the explicit ID, the last choice for a new conversation, the person's default, the system default and the first available Chat Agent in order. Wait for an agent before submitting. Once the conversation is accepted, call `remember(agent.id)` to share the choice with the panel. Opening an existing conversation should leave this preference alone.

## 4. Replace a part or a page

```tsx
agents.components.replace(
  'MessageItem',
  function MyMessage({ Default, ...props }) {
    return (
      <div className='rounded-lg ring-1 ring-primary/20'>
        <Default {...props} />
      </div>
    );
  },
);
```

Replaceable parts: `MessageItem`, `Composer`, `ConversationListItem`, `PanelHeader`, `PanelHistoryHeader` (the panel's header over the conversation list), `ToolCard`, `ConfirmationCard`. A whole page, in the App's runtime definition:

```ts
routeComponentOverrides: defineClientRouteComponentOverrides([
  { routeId: '@nocobase/app-plugin-agents:agentChat', componentLoader: () => import('./pages/my-chat.js') },
]),
headerActionOverrides: defineHeaderActionOverrides([{ name: 'agent', component: MyAgentButton }]),
```

The page routes are `agentChat`, `agents`, `models`, `runtimes`, `skills`, `usage` and `agentPreferences`.

## 5. Copy it out (last resort)

```bash
yes n | pnpm exec shadcn add @nocobase/agent-chat
```

The block is generated from the plugin's panel. Register `agents({ headerAction: false, panel: false })`: the plugin's button and panel step aside, while its provider stays so the copied block's hooks (`@nocobase/app-plugin-agents/client/chat`) work. Mount the block's `ChatPanel` beside `<main>` and its header button yourself. Later plugin versions do not update the copy: merge each new version of the block by hand.
