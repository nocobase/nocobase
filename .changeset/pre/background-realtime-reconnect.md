---
'@nocobase/app-client': patch
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Signed-in users enter the application without waiting for the WebSocket connection. Sign-in, sign-out and account switches still reconnect it as the current identity in the background, first permission and page reads go over HTTP at once instead of waiting up to ten seconds for a slow or blocked connection, and a later acknowledgement still revalidates permissions and refreshes data. The Default template replaces the full-screen "Unable to connect" page with a non-blocking warning notice below the header for offline devices and connections that cannot open, with a Retry now action, and hides it when the network recovers. On a phone the notice keeps to one line and unfolds to show its full message.
