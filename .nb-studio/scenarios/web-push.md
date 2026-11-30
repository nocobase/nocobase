---
function: "Browser push notifications"
---

```json
[
  {
    "key": "web-push.subscribe",
    "title": "A user enables notifications on a browser",
    "expected": "The current browser appears among the user's registered devices.",
    "permission": true,
    "requires": [
      "device"
    ]
  },
  {
    "key": "web-push.rename",
    "title": "A user labels a registered browser",
    "expected": "The push device list shows the saved device label.",
    "permission": true,
    "requires": [
      "device"
    ]
  },
  {
    "key": "web-push.test",
    "title": "A user tests delivery to a registered browser",
    "expected": "The intended browser displays the test notification and the application's monochrome badge where the platform displays badges.",
    "permission": true,
    "requires": [
      "device"
    ]
  },
  {
    "key": "web-push.unsubscribe",
    "title": "A user removes a registered browser",
    "expected": "The browser disappears from the user's registered devices and stops receiving new notifications.",
    "permission": true,
    "requires": [
      "device"
    ]
  }
]
```
