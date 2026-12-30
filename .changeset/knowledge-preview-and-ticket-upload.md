---
'@nocobase/app-plugin-knowledge': patch
---

Preview a knowledge file as a PDF only when its content is a PDF, so a page or script uploaded under a `.pdf` name no longer runs in the reader's browser; HTML, XML and script types are served as `application/octet-stream`. Uploading a file with a proposal ticket now refuses a missing, wrong, used or expired ticket before reading the file. `ProposalService` gains `checkTicket(ticketId, token)`.
