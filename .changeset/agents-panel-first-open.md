---
'@nocobase/app-plugin-agents': patch
---

Open the Agent panel at once on its first use. The panel's code and the data its first screen shows (the agents, the chat models and the conversation list) now load once the page has finished loading after sign-in and the browser is idle, and as soon as the Agent button is hovered or focused, into the plugin's query cache. Until the code arrives, a placeholder of the panel's size — its title bar, loading rows and the message box's outline — stands in for it beside the page, or full screen on a phone; ⌘J / Ctrl+J and Escape close it and return the focus as they do for the panel. The panel no longer goes through `React.lazy`, whose Suspense reveal throttle held a first opening back for up to 300 ms after its code had arrived, and it loads only the panel rather than the conversation page and workspace that share its entry. A browser with data saving turned on loads the panel only when it is reached for.
