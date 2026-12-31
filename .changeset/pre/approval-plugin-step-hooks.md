---
'@nocobase/app-plugin-approvals': minor
---

Let approval extensions offer `afterEnter` and `afterLeave` hooks on the steps they add. A step type declares them with `hooks`, and approvals can then write `hooks/node.<key>.afterEnter.ts` and `hooks/node.<key>.afterLeave.ts` for the step. Hooks of a phase the type does not declare still fail the check.
