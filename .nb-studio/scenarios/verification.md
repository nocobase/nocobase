---
function: Verification codes
---

```json
[
  {
    "key": "verification.register",
    "title": "A developer registers verification in the default template",
    "expected": "The generated client entry passes type checking and the application builds with verification enabled."
  },
  {
    "key": "verification.send-code",
    "title": "A user requests a verification code",
    "expected": "The code arrives at the chosen test address and is associated with the pending request.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "verification.step-up",
    "title": "A user verifies an identity challenge for a protected action",
    "expected": "A valid code completes the challenge for a signed-in user. API keys, including keys with the same permissions as their owner, receive no step-up token.",
    "permission": true
  },
  {
    "key": "verification.phone",
    "title": "A user verifies a replacement phone number",
    "expected": "The verified number is shown on the user's account after the challenge is completed.",
    "permission": true,
    "requires": ["device"]
  }
]
```
