# @nocobase/app-plugin-notification-example

This example demonstrates a small business workflow around task assignment and in-app notifications.

Create a task, select an application user as the assignee, and send a notification containing the task summary. The recipient can open the notification, view the task details, and update the task. Successful updates notify related people other than the current editor; when the assignee changes, both the previous and new assignees receive the follow-up notification.

The example resolves `notificationServiceToken` from `@nocobase/notification`. In `server/templates.ts`, `notifications.templates.register()` supplies editable English `defaults` for both task events. In Notifications settings, change the assignment title to `Assigned: {{title}}` and preview it with the sample task. The next assignment uses the saved title. Reset the template to restore the original wording.

The routes call `notifications.send({ to: { users }, template, data, target, source, idempotencyKey })` once per recipient. The policy requires the inbox, enables Web Push by default and makes email opt-in.

The built-in inbox works without external credentials. To try email, configure an email channel and set `app.publicOrigin` (or `APP_PUBLIC_ORIGIN`) to the public HTTP(S) origin. Turn on email for task notifications in your personal preferences. The assignment and update templates include an “Open task” link only when `channelType === 'email'` and `targetUrl` is available. The inbox and Web Push open the original task route when selected and show the summary without a URL.

## API

Every route requires a signed-in user and lives under `/api/notificationExample`:

| Method  | Path                     | Answers                                                                 |
| ------- | ------------------------ | ----------------------------------------------------------------------- |
| `GET`   | `/assignees`             | `{ data, meta: { total } }`, the active users a task may be assigned to |
| `GET`   | `/tasks?page=&pageSize=` | `{ data, meta: { page, pageSize, total } }`, pageSize ≤ 100             |
| `POST`  | `/tasks`                 | `201 { data }` from `{ title, description, assigneeId }`                |
| `GET`   | `/tasks/{taskId}`        | `{ data }`                                                              |
| `PATCH` | `/tasks/{taskId}`        | `{ data }`; send only the fields that change                            |

A task's `createdAt` and `updatedAt` are RFC 3339 UTC timestamps, such as `2026-10-04T08:30:00.000Z`.

Errors use the standard body with domain `notificationExample`. Only a task's creator and assignee may read or update it; anyone else gets `403 TASK_ACCESS_DENIED` whether or not the task exists. Reassigning by someone other than the creator is `403 TASK_ASSIGNMENT_FORBIDDEN`, and an inactive or unknown assignee is `400 ASSIGNEE_NOT_FOUND` with a field violation on `assigneeId`.

Each route declares itself for the application's API document, which a signed-in user reads at `/api/swagger/docs`. In `server/routes/index.ts`, `describeRoute()` from `@nocobase/app-server/router` gives the `NotificationExample` tag, a summary, an `operationId` (`notificationExampleListAssignees`, `notificationExampleListTasks`, `notificationExampleGetTask`, `notificationExampleCreateTask`, `notificationExampleUpdateTask`) and the responses, the reasons above included; `apiValidator()` validates the path, query and body and documents them; the task and user schemas live in `server/routes/schemas.ts` with `.meta({ ref })`.

## Realtime task consumers

Task creation and updates publish a user-scoped invalidation to the creator and current assignee; reassignment also invalidates the previous assignee. Import `TASKS_TOPIC` and task response types from `@nocobase/app-plugin-notification-example/realtime`. Events contain only `{ changed: true }`, so consumers refetch the authenticated task API with `useRealtimeRefresh` and retain its participant permission checks. An announcement failure is logged without turning a committed write into a failed response.

The realtime example plugin consumes this topic for its collaborative board and reuses `readTasksForExport` from the Server export for its bounded, participant-filtered CSV snapshot. Task writes update only the submitted fields. These contracts share the existing task records; they do not create a second task model.
