---
function: 项目与项目访问
---

```json
[
  {
    "key": "projects.browse",
    "title": "成员在项目列表中找到并打开自己的项目",
    "expected": "按项目名称搜索后，目标项目出现在项目列表中；打开后项目页显示该项目的详情和该成员可见的任务。",
    "permission": true
  },
  {
    "key": "projects.create",
    "title": "项目管理员新建项目",
    "expected": "新命名的项目出现在项目列表中。手机宽度（390px）下，项目列表标题同一行右侧的新建入口只显示加号，读屏名称为「新建项目」；桌面宽度显示加号和「新建项目」文字。",
    "permission": true
  },
  {
    "key": "projects.edit",
    "title": "A project administrator edits project details",
    "expected": "The project's header shows the saved name after a refresh.",
    "permission": true
  },
  {
    "key": "projects.visibility",
    "title": "A project administrator makes a project private",
    "expected": "Members retain access and nonmembers can no longer open the project or its issues.",
    "permission": true
  },
  {
    "key": "projects.start",
    "title": "A project administrator starts a planned project",
    "expected": "The project status shows In Progress.",
    "permission": true
  },
  {
    "key": "projects.pause",
    "title": "A project administrator pauses an active project",
    "expected": "The project status shows Paused.",
    "permission": true
  },
  {
    "key": "projects.complete",
    "title": "A project administrator completes a project",
    "expected": "The project status shows Completed.",
    "permission": true
  },
  {
    "key": "projects.cancel",
    "title": "A project administrator cancels a project",
    "expected": "The project status shows Canceled.",
    "permission": true
  },
  {
    "key": "projects.resume",
    "title": "A project administrator resumes a paused project",
    "expected": "The project status returns to In Progress.",
    "permission": true
  },
  {
    "key": "projects.delete",
    "title": "A project administrator removes a disposable project",
    "expected": "The deleted project disappears from the available project list.",
    "permission": true
  },
  {
    "key": "projects.member-add",
    "title": "A project administrator adds a member",
    "expected": "The invited user appears among the project's members and can open the private project.",
    "permission": true
  },
  {
    "key": "projects.member-remove",
    "title": "A project administrator removes a member",
    "expected": "The removed user no longer has access granted solely through membership.",
    "permission": true
  },
  {
    "key": "projects.invite",
    "title": "项目管理员发出项目邀请",
    "expected": "待处理邀请显示目标收件人和项目。邀请对话框中每个已选项目标签的 × 按钮以「移除 <项目名>」命名，按名称点击后只移除该项目。",
    "permission": true
  },
  {
    "key": "projects.accept-invite",
    "title": "An invitee joins the intended project",
    "expected": "The invitee appears as a member of the project named on the invitation.",
    "permission": true
  },
  {
    "key": "projects.resend-invite",
    "title": "An administrator resends a project invitation",
    "expected": "The intended test inbox receives a renewed invitation to that project.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "projects.revoke-invite",
    "title": "A project administrator withdraws a project invitation",
    "expected": "The invitee can no longer use the withdrawn invitation to join.",
    "permission": true
  },
  {
    "key": "projects.resource-add",
    "title": "A project administrator adds a project resource",
    "expected": "The project lists the new resource under its displayed name.",
    "permission": true
  },
  {
    "key": "projects.resource-edit",
    "title": "A project administrator changes a resource",
    "expected": "The project resource list shows the updated resource details.",
    "permission": true
  },
  {
    "key": "projects.resource-remove",
    "title": "A project administrator removes a resource",
    "expected": "The resource disappears from the project without removing the project.",
    "permission": true
  }
]
```
