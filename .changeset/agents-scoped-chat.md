---
'@nocobase/app-plugin-agents': patch
---

A business plugin can now open the chat panel on a conversation in its online agent scope with `useChatPanel().openScopedChat({ scope, subject, uiSources, draft })`. The panel keeps its conversation when it is in the same scope and has no message yet, or when it is about the same subject, and only updates the context and the draft; otherwise it creates one conversation in that scope. Clicks made while one is being created wait for it, so opening the agent from several places in a row no longer fills the history with untitled conversations, and a conversation in progress about the same record is not replaced.

An `emptyState` slot registration can name a `scope`: it then replaces the panel's introduction on an empty conversation opened in that scope, also when the page asked to hide the introduction, so a business can explain what the agent may do there and offer examples that fill the message box. Every `emptyState` component now also receives the conversation, its scope and its subject.
