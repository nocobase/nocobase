---
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-agents': patch
---

Keep the mobile header and conversation title visible when the soft keyboard opens by adding `interactive-widget=resizes-content` and dynamic viewport sizing (`h-dvh`) to the application shell, and by pinning both the shell and the mobile Agent panel to `visualViewport.offsetTop` and `visualViewport.height` on browsers that shrink only the visual viewport.
