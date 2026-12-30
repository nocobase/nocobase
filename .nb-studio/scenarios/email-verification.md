---
function: Email verification
---

```json
[
  {
    "key": "email-verification.accept-invite",
    "title": "An invited user joins while email verification is required",
    "expected": "After creating the account, the page says that it was created and which address the verification email went to, and offers Resend verification email. Exactly one verification email arrives; after opening its link, the user signs in.",
    "requires": ["mail"]
  },
  {
    "key": "email-verification.created-user",
    "title": "A user an administrator created signs in for the first time while email verification is required",
    "expected": "One verification email arrives at the address the administrator entered, and the user signs in after opening its link. An account created while verification is not required gets no email and signs in directly.",
    "requires": ["mail"]
  },
  {
    "key": "email-verification.sign-in",
    "title": "A member with an unverified email address signs in while email verification is required",
    "expected": "With the right password, by email or username, the sign-in page says that a verification email was sent and offers Resend verification email; after opening the link in it, the member signs in, also after an administrator changed their address. A wrong password sends nothing and shows the usual message, and sending too often shows Too many attempts. An invalid or expired link returns to the sign-in page, which says how to get a new one.",
    "requires": ["mail"]
  }
]
```
