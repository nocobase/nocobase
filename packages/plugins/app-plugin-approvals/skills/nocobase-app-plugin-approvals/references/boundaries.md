# Boundaries and handoff

Check available collections with `pnpm nocobase approvals options --include-collections --json`. If a required collection is missing, confirm its name, keys, field types and access with the application developer. For example, purchase receiving needs readable orders and lines with a common order key. The application developer owns provisioning and migrations.

Complete and test the independent fields, routing and assignments. Report missing data and untested paths in the conversation. If a session lacks permission, ask an authorized administrator to review the proposed changes. Keep activation pending until required checks pass.

## Activate, enable, disable, or switch versions

**Approval publisher** — “Open the candidate's designer at `<app entry URL>/settings/approvals/flows/<key>/<no>/flow`. Review the check and test results and the activation dialog's change summary against the current version, then use the designer's activation controls when the candidate is ready.” The pages do not mark which changes an agent made; the change summary is what the publisher confirms, so say in your handoff what you changed. For an enable or disable request, point to the approval's enable switch. For a version switch, link to the requested version in the designer. If required work is pending, include it with the link and ask the responsible person to finish it before activation.
