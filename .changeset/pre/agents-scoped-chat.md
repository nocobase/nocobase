---
'@nocobase/app-plugin-agents': patch
---

A business plugin can now open the chat panel on a conversation in its online agent scope with `useChatPanel().openScopedChat({ scope, subject, uiSources, draft })`. The panel keeps its conversation when it is in the same scope and has no message yet, or when it is about the same subject, and replaces its context and draft with those of the latest entry, so a message never carries another record's context; otherwise it creates one conversation in that scope. A first message still being sent keeps the conversation for its own record. If creating the conversation fails, the panel stays as it was and the call rejects, so the context never lands in a conversation outside the scope. Clicks made while one is being created wait for it, so opening the agent from several places in a row no longer fills the history with untitled conversations, and a conversation in progress about the same record is not replaced.

An `emptyState` slot registration can name a `scope`: it then replaces the panel's introduction on an empty conversation opened in that scope, also when the page asked to hide the introduction, so a business can explain what the agent may do there and offer examples that fill the message box. Every `emptyState` component now also receives the conversation, its scope and its subject.
