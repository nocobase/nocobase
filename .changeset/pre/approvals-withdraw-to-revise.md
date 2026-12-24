---
'@nocobase/app-plugin-approvals': minor
---

Withdrawing an approval now takes it back to its applicant instead of ending it. The applicant changes and resubmits the same document as a new round from the first step, or cancels it for good; a document returned by an approver can be canceled the same way. "Waiting for me" lists withdrawn and returned documents under "To revise", the badges count them (`toRevise` in the task counts), and lists, details and approval management tell the two apart (`revisionCause`).

For plugins and hooks, a withdrawn document is `returned`, not `withdrawn`: a waiting step still gets `leave('cancelled')`, but `afterEnd` and its `withdrawn` outcome now run only when the applicant cancels. Code that releases something on withdrawal should do it when a step is left or the document is canceled. Documents withdrawn before this change stay ended and read "Canceled".
