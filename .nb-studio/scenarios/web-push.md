---
function: Browser push notifications
---

```json
[
  {
    "key": "web-push.subscribe",
    "title": "A user enables notifications on a browser",
    "expected": "The browser appears among the signed-in user’s registered devices. An API key acting as that user cannot register a device or change a subscription.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.blocked",
    "title": "A user opens push devices in a browser that blocks notifications",
    "expected": "An alert explains how to allow notifications with a Check again button instead of the subscribe form, and the user's other devices are still listed.",
    "requires": ["device"]
  },
  {
    "key": "web-push.unconfigured",
    "title": "A user opens push devices while the server has no push channel",
    "expected": "An alert says push is not configured and asks them to contact an administrator; no subscribe form is shown."
  },
  {
    "key": "web-push.rename",
    "title": "A user labels a registered browser",
    "expected": "The push device list shows the saved device label.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.test",
    "title": "A user tests delivery to a registered browser",
    "expected": "The intended browser displays the test notification and the application's monochrome badge where the platform displays badges.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.unsubscribe",
    "title": "A user removes a registered browser",
    "expected": "The browser disappears from the user's registered devices and stops receiving new notifications.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.base-path",
    "title": "A user opens a push notification from an application served under a sub-path such as /main",
    "expected": "The notification arrives, a long message ends with an ellipsis, and clicking it opens the related page inside the application.",
    "requires": ["device"]
  },
  {
    "key": "web-push.device-limit",
    "title": "A user turns on push on one browser more than the device limit allows",
    "expected": "A message says the device limit is reached and asks them to remove a device they no longer use; the existing devices stay listed.",
    "requires": ["device"]
  },
  {
    "key": "web-push.sign-out",
    "title": "A user signs out on a browser with push turned on",
    "expected": "Sign-out completes, the browser no longer appears among the user's devices and the installed app's icon badge is cleared.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.shared-browser",
    "title": "A second user turns on push on a browser another account used before",
    "expected": "The browser appears among the second user's devices and receives the second user's notifications, not the first user's.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.renewal",
    "title": "A user whose browser is on returns after the server's push key changed or the browser renewed its subscription",
    "expected": "The same device stays in the user's list with its name and paused or active state, keeps receiving the user's notifications, and never appears in another account's list.",
    "permission": true,
    "requires": ["device"]
  },
  {
    "key": "web-push.renewal-offline",
    "title": "A user whose browser went offline while its push subscription was renewed opens the push settings again",
    "expected": "The same device stays in the user's list and receives the user's next notification.",
    "requires": ["device"]
  },
  {
    "key": "web-push.removed-elsewhere",
    "title": "A user removes a browser from another device while that browser still has the settings open",
    "expected": "After the browser's settings reload, the removed device does not come back in the user's list until the user turns push on again there.",
    "requires": ["device"]
  },
  {
    "key": "web-push.app-badge",
    "title": "A user with unread inbox messages looks at the installed app's icon",
    "expected": "The icon shows the unread count and updates when messages are read.",
    "requires": ["device"]
  },
  {
    "key": "web-push.pause-resume",
    "title": "A user pauses push on one browser and resumes it",
    "expected": "A paused browser shows as paused in the push device list and receives no push notifications; after resuming, it shows as active and receives them again.",
    "requires": ["device"]
  }
]
```
