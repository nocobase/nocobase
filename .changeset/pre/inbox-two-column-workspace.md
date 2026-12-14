---
'@nocobase/app-plugin-notification-in-app': patch
'@nocobase/app-skills': patch
---

The inbox page is now a two-column workspace across the whole content area, under an Inbox breadcrumb: Pending, Unread and All are tabs above the list, and one type filter also lists the notification categories. `InboxLayout` no longer renders the `rail` it is given and `InboxRail` is deprecated. The header popover offers a retry when messages cannot load instead of saying there are none, and reports a failed "Mark all as read". The UI Library catalog in the app development Skill describes the new inbox block.
