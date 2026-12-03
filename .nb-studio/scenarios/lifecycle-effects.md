---
function: Durable workflow examples
---

```json
[
  {
    "key": "lifecycle-effects.invoice",
    "title": "A user completes the example invoice",
    "expected": "The invoice view shows the completed state and effect outcome.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.order-checkout",
    "title": "A user starts checkout on a sample order",
    "expected": "The order reaches its awaiting-payment state with a checkout session.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.order-pay",
    "title": "A user completes the sandbox payment for a sample order",
    "expected": "The order displays the recorded payment and paid state.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.order-fulfill",
    "title": "An operator fulfills a paid sample order",
    "expected": "The order details show fulfillment completed.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.order-cancel",
    "title": "A user cancels an eligible sample order",
    "expected": "The order status shows that it is canceled.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.order-refund",
    "title": "An operator requests a refund for a paid sample order",
    "expected": "The order records the completed sandbox refund.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.export",
    "title": "A user starts a lifecycle export",
    "expected": "The export appears with its progress and generated output on completion.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.export-phone",
    "title": "A user opens the exports list on a phone for the first time",
    "expected": "At 375×667 with no saved guide preference and without scrolling, the About this example guide is folded to its title and the top edge of the Exports card is at most 300px from the top of the screen."
  },
  {
    "key": "lifecycle-effects.purchase",
    "title": "A user confirms a sample purchase",
    "expected": "The purchase shows the resulting confirmation and the reserved inventory.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.fulfillment",
    "title": "An operator advances an example fulfillment",
    "expected": "The fulfillment detail shows the resulting state and event.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.subscription",
    "title": "A user advances an example subscription",
    "expected": "The subscription detail shows the new state and corresponding event.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.retry-effect",
    "title": "An operator retries an unsuccessful workflow effect",
    "expected": "The workflow detail shows a new attempt for the selected effect.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.continue-effect",
    "title": "An operator continues a workflow effect that needs attention",
    "expected": "The workflow detail shows the effect has resumed from the selected state.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.cancel-effect",
    "title": "An operator cancels a pending workflow effect",
    "expected": "The effect history records its canceled state.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.trigger",
    "title": "An operator runs due workflow triggers",
    "expected": "Eligible records display the resulting workflow transition.",
    "permission": true
  },
  {
    "key": "lifecycle-effects.parameters",
    "title": "An administrator saves reviewer settings for a lifecycle example",
    "expected": "The saved parameter group lists the intended reviewers.",
    "permission": true
  }
]
```
