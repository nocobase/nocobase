---
function: "Releases and deployment requests"
---

```json
[
  {
    "key": "deployments.upload-release",
    "title": "An operator uploads a release artifact",
    "expected": "A release with the intended artifact and version appears in the application.",
    "permission": true
  },
  {
    "key": "deployments.image-release",
    "title": "An operator registers an image release",
    "expected": "The release list shows the requested image reference and version.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployments.edit-release",
    "title": "An operator updates release metadata",
    "expected": "The release detail shows the saved description or version label.",
    "permission": true
  },
  {
    "key": "deployments.promote-release",
    "title": "An operator promotes a candidate release",
    "expected": "The release shows its new promoted channel or state.",
    "permission": true
  },
  {
    "key": "deployments.deploy",
    "title": "An operator deploys a release",
    "expected": "The application reports the selected release as its running version.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployments.rollback",
    "title": "An operator rolls back a deployment",
    "expected": "The application reports the selected prior release as its running version.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployments.cancel",
    "title": "An operator cancels a pending deployment",
    "expected": "The deployment shows a canceled state without activating the pending release.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployments.request",
    "title": "A requester submits a deployment for approval",
    "expected": "A pending request shows the intended application, environment, and release.",
    "permission": true
  },
  {
    "key": "deployments.approve-request",
    "title": "An approver approves a deployment request",
    "expected": "The request is recorded as approved and its deployment is created.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployments.reject-request",
    "title": "An approver declines a pending deployment request",
    "expected": "The request is recorded as rejected and does not start a deployment.",
    "permission": true
  },
  {
    "key": "deployments.withdraw-request",
    "title": "A requester cancels their pending deployment request",
    "expected": "The request is shown as canceled and no approval remains pending.",
    "permission": true
  }
]
```
