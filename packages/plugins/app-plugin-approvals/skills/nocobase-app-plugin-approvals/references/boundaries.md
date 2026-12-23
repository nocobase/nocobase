# Boundaries and handoff

Check available collections in the application schema. If a required collection is missing, confirm its name, keys, field types and access with the application developer. For example, purchase receiving needs readable orders and lines with a common order key. The application developer owns provisioning and migrations.

Complete and test the independent fields, routing and assignments. Report missing data and untested paths in the conversation. If a session lacks permission, ask an authorized administrator to review the proposed changes. Leave the version unused (no **Use this version**) until required checks pass.

## Use or switch versions, open or close submissions

A publisher must review the configuration, changes and assignees in Approval management before choosing **Use this version** or changing **Enable approval flow**. Neither action has a remote CLI command. Agents, scoped API keys and service account keys cannot perform either action, even with Manage approval flows.

**Approval publisher** — “Open the candidate's designer at `<app entry URL>/settings/approvals/flows/<key>/<no>/flow`. Review the check and test results and the change summary shown before using it against the current version, then choose **Use this version** in the designer when the candidate is ready.” The pages do not mark which changes an agent made; the change summary is what the publisher confirms, so say in your handoff what you changed. To open or close submissions, point to the approval's **Enable approval flow** switch. For a version switch, link to the requested version in the designer. If required work is pending, include it with the link and ask the responsible person to finish it before the version is used.
