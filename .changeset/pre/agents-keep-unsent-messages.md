---
'@nocobase/app-plugin-agents': patch
---

Keep a chat message the server refused, such as one sent while the agent was replying, when the page is reloaded: it shows again as "Not sent" with its files, to send again or discard. It is kept for the signed-in person in the current browser tab only, and forgotten once it is sent, discarded or the person signs out. A message whose files were deleted after a day says so, and discarding a message deletes its files. An application that mounts its own `ChatProvider` gets this by passing `memoryScope`.
