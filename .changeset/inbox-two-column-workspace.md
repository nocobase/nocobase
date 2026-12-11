---
'@nocobase/app-plugin-notification-in-app': patch
---

The inbox page is now a two-column workspace across the whole content area: Pending, Unread and All are tabs above the list, one type filter also lists the notification categories, and the page switches to one column with a way back to the list whenever it is narrower than 768px, including when a side panel such as the Agent panel is open. `InboxLayout` no longer renders the `rail` it is given and `InboxRail` is deprecated. The header popover now shows a one-line summary and a mark-read button for each unread message, offers a retry when messages cannot load instead of saying there are none, reports a failed "Mark all as read", and links to the notification preferences, which the page header links to as well.
