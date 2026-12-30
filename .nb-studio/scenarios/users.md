---
function: User management
---

```json
[
  {
    "key": "users.large-role",
    "title": "An administrator filters the directory by a role with more than 1,000 members",
    "expected": "The last page shows the remaining members in the selected order and the total includes all visible members of that role.",
    "permission": true
  },
  {
    "key": "users.reserved-email",
    "title": "An administrator invites someone whose email is reserved by a deleted account",
    "expected": "The invitation form identifies the conflicting address in the submitted list, and no pending invitation is created for any address in the batch."
  },
  {
    "key": "users.unavailable-role",
    "title": "An administrator invites someone with a role that is no longer available",
    "expected": "The role is rejected and the invitation list stays unchanged.",
    "permission": true
  },
  {
    "key": "users.create-scoped",
    "title": "A delegated administrator assigns a role while creating a user outside the allowed scope",
    "expected": "The administrator sees an access denial and the account is absent from the directory.",
    "permission": true
  },
  {
    "key": "users.invite-limit",
    "title": "An invitee retries an invitation after too many attempts",
    "expected": "The invitation service returns HTTP 429 for repeated attempts within the limit window and accepts a valid unused link after the window ends."
  },
  {
    "key": "users.list",
    "title": "An administrator finds a user",
    "expected": "Search results and totals only include accounts in the allowed scope. The Users page shows the matching account, its status as a compact label with a light background and no visible outline, and opens that account's details.",
    "permission": true
  },
  {
    "key": "users.legacy-directory",
    "title": "A member opens a profile through the application's original directory routes after an upgrade",
    "expected": "Administrators and members with full directory access can browse the list and open a profile. Members with limited or no access see an access denial for both the list and a direct profile link.",
    "permission": true
  },
  {
    "key": "users.phone-list",
    "title": "An administrator finds and manages a user on a phone",
    "expected": "At phone width the Users list shows one card per user with name, status as a compact label with a light background and no visible outline, username, email, assigned roles, creation date and an actions menu, and search, Filters, Sort and Refresh share one row without horizontal scrolling."
  },
  {
    "key": "users.sort",
    "title": "An administrator sorts users by email or creation date",
    "expected": "The Users list shows the accounts in the chosen order of email or creation date, on desktop through the column header and on a phone through the Sort menu, and keeps that order after a refresh."
  },
  {
    "key": "users.create",
    "title": "An administrator creates an account",
    "expected": "The account appears in Users after creation. The New user button shows a plus and text on desktop and an accessible plus on a phone. A viewer without Create cannot open the form, even by URL.",
    "permission": true
  },
  {
    "key": "users.create-username-rules",
    "title": "An administrator creates a user with a username that breaks the username rules",
    "expected": "The Username field of New user always shows the rule (3 to 30 characters, only English letters, digits, underscores and periods). Entering zhang-san, 张三 or ab shows the specific reason under Username and sends nothing, and a request sent directly is refused with 400 naming the username field. Changing it to zhangsan in the same open dialog creates the account, and leaving it empty also creates one."
  },
  {
    "key": "users.edit-username-rules",
    "title": "An administrator renames a user's username to one that breaks the username rules",
    "expected": "In Edit user, changing the username to zhang-san shows the reason under Username and saves nothing, and a request sent directly is refused with 400 naming the username field. An existing username left unchanged still saves with other edits, and changing it to zhang.san saves it."
  },
  {
    "key": "users.save-outcome-unknown",
    "title": "An administrator retries a new user whose save result is unknown",
    "expected": "After a server error or lost connection, the New user dialog stays open with the input kept and says the last save's result is unknown, with a Retry action and a pointer to the Users list; editing the form and saving again sends nothing. Retry sends the original content again and the account appears in Users exactly once, and a retry refused for a reason that does not prove the first save failed keeps the unknown-result message and Retry."
  },
  {
    "key": "users.edit-outcome-unknown",
    "title": "An administrator retries an edit whose save result is unknown",
    "expected": "After a server error or lost connection, Edit user stays open with the edits kept and says the last save's result is unknown, with a Retry action. Retry saves the original edits once, and the user's details show them after a refresh."
  },
  {
    "key": "users.retry-refused",
    "title": "An administrator corrects a new user after a retry is refused",
    "expected": "When Retry of a save with an unknown result is answered that the username is invalid or already used, the reason shows under Username and the unknown-result message disappears. Changing the username and choosing Create then creates the account."
  },
  {
    "key": "users.retry-refused-reason",
    "title": "An administrator gets a refusal that names no field when retrying a save",
    "expected": "When Retry of a save with an unknown result is refused for a reason such as a role scope that no longer exists, the form shows that reason, says whether the earlier save went through is still unknown, and offers Retry and Not saved. After Not saved, choosing Create sends the current input as a new save."
  },
  {
    "key": "users.reopen-outcome-unknown",
    "title": "An administrator reopens New user after leaving a save whose result is unknown",
    "expected": "Reopening New user shows at once that an earlier save has an unknown result and asks to check the Users list; Create sends nothing until Not saved, continue is chosen. After that the form saves the new input as a new account."
  },
  {
    "key": "users.edit",
    "title": "An administrator edits a user",
    "expected": "The updated name persists after refresh. A visible account outside the edit scope shows an access denial. Hidden accounts look the same as missing accounts. A denied edit leaves the profile and roles unchanged, including in an application that took over the user update route before upgrading.",
    "permission": true
  },
  {
    "key": "users.disable",
    "title": "An administrator disables a user",
    "expected": "The account is shown as disabled. The user cannot start a new session, and their open sessions, API keys and earlier password reset links stop working, including for changing their profile or password.",
    "permission": true
  },
  {
    "key": "users.enable",
    "title": "An administrator re-enables a disabled user",
    "expected": "The account can sign in again with its current password.",
    "permission": true
  },
  {
    "key": "users.enable-reset-links",
    "title": "A re-enabled user resets a forgotten password",
    "expected": "A password reset link the user received before the account was disabled, including before an upgrade, shows that the link is invalid and leaves the password unchanged. A link requested after the account was re-enabled sets the new password, and only the new password signs in.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "users.reset-password",
    "title": "An administrator resets a user's password",
    "expected": "The selected user can sign in using the newly set password, and a password reset link sent to them before the reset no longer changes the password.",
    "permission": true
  },
  {
    "key": "users.reset-password-unconfirmed",
    "title": "An administrator finishes a password reset whose result was lost after another action on the user is refused",
    "expected": "Reopening Reset password still shows the password first sent, locked, and Reset password completes with that same password; the user signs in with it."
  },
  {
    "key": "users.revoke-sessions",
    "title": "An administrator revokes a user's sessions",
    "expected": "The confirmation says the account will be signed out on every browser and device and must sign in again. After confirming, a previously signed-in browser for that user is required to sign in again.",
    "permission": true
  },
  {
    "key": "users.set-role",
    "title": "An administrator changes a user's role assignments",
    "expected": "The selected user gains the assigned role. Delegated administrators cannot change their own roles or add or remove roles they do not hold, including when creating an account.",
    "permission": true
  },
  {
    "key": "users.unrestricted-account",
    "title": "An administrator manages another superuser",
    "expected": "Only an unrestricted administrator can change a superuser’s profile, password, roles, sessions or account status, or delete the account, even when another superuser exists.",
    "permission": true
  },
  {
    "key": "users.service-account",
    "title": "An administrator looks up a service account in the user directory",
    "expected": "The directory, individual account actions and scope previews treat the service account as missing, and its system key remains unchanged.",
    "permission": true
  },
  {
    "key": "users.command-access",
    "title": "A caller finds the available user management commands",
    "expected": "The CLI lists only commands the caller can use. A scoped key with View can list users and role options through MCP, which offers invitation management and user changes only to a key given those actions.",
    "permission": true
  },
  {
    "key": "users.delete",
    "title": "An administrator removes a disposable user",
    "expected": "The removed account is absent from the Users list and can no longer sign in.",
    "permission": true
  },
  {
    "key": "users.delete-unavailable",
    "title": "An administrator looks for Delete where user deletion is not configured",
    "expected": "In an application without user deletion configured, no user's actions menu offers Delete, and in one with it configured every account but the administrator's own offers it.",
    "permission": true
  },
  {
    "key": "users.create-needs-assign-role",
    "title": "A member who may create users but not assign roles opens New user",
    "expected": "Opening the New user address shows a dialog explaining that creating a user also sets roles and that the assign-role permission is needed, with no form to fill in.",
    "permission": true
  },
  {
    "key": "users.invite",
    "title": "An administrator creates a user invitation",
    "expected": "A member with directory access and Users · Invite can send an invitation without selecting a record scope for Invite. The pending list shows the recipient. Invitations with roles require full-directory Assign roles access and roles the inviter holds. The invitation list never reveals private plugin data.",
    "permission": true
  },
  {
    "key": "users.invite-discard",
    "title": "An administrator closes Invite users before sending",
    "expected": "With addresses typed or roles changed, Cancel, the close button, Escape and a click outside each ask before they are dropped. An untouched dialog and the results of a sent invitation close at once. A refused send is told above the email addresses, which stay as typed."
  },
  {
    "key": "users.invite-limits",
    "title": "An administrator invites more addresses than allowed",
    "expected": "Sending more than 50 addresses, or an address longer than 255 characters, explains the problem in the dialog and no invitation is created."
  },
  {
    "key": "users.invite-required-role",
    "title": "An administrator who cannot assign roles invites while a role is required for new accounts",
    "expected": "An administrator with Users · Assign roles chooses the required role and sends the invitation. One with only Users · View and Users · Invite sees Send stay disabled until the roles have loaded, gets Retry when they fail to load, and then reads that a required role needs the assign-roles permission, and no invitation is created.",
    "permission": true
  },
  {
    "key": "users.accept-invite",
    "title": "An invited user accepts an invitation",
    "expected": "The new account can sign in with the role stated in the invitation. A personal or service API key cannot accept the invitation.",
    "permission": true
  },
  {
    "key": "users.accept-invite-verify-email",
    "title": "An invited user joins while email verification is required",
    "expected": "After creating the account, the page says that it was created and which address the verification email went to, and offers Resend verification email. Exactly one verification email arrives; after opening its link, the user signs in.",
    "requires": ["mail"]
  },
  {
    "key": "users.create-verify-email",
    "title": "A user an administrator created signs in for the first time while email verification is required",
    "expected": "One verification email arrives at the address the administrator entered, and the user signs in after opening its link. An account created while verification is not required gets no email and signs in directly.",
    "requires": ["mail"]
  },
  {
    "key": "users.accept-invite-username",
    "title": "An invited user picks a username that breaks the username rules",
    "expected": "The invitation page shows the username rule under Username. Entering zhang-san explains the reason under the field and sends nothing, a request sent directly is refused with 400 naming the username field, and the invitation stays open; a corrected username creates the account."
  },
  {
    "key": "users.accept-invite-form-language",
    "title": "An invited user fixes form problems after switching the page language",
    "expected": "Name and Password are marked required with a red asterisk, while Email and Username are not. A missing name, a too-short password and a username already taken stay on screen after switching the page language and are shown in the newly chosen language."
  },
  {
    "key": "users.accept-invite-outcome-unknown",
    "title": "An invited user retries after losing the connection while accepting",
    "expected": "After the connection drops while accepting, the page keeps the input locked, says it could not confirm whether the account was created and offers Retry. Retry creates exactly one account; when the lost request had already accepted the invitation, the page says the account was created and offers Go to sign in instead of signing in automatically."
  },
  {
    "key": "users.accept-invite-sign-in-failed",
    "title": "An invited user's automatic sign-in fails after accepting",
    "expected": "When the account is created but signing in with the new password fails, or the session the application ends up with is missing or belongs to another account, the page leaves Joining…, says that signing in failed, and offers Go to sign in, which replaces the invitation page in the browser history and shows the sign-in form. While another account is signed in, it offers Sign out and go to sign in instead: the sign-in form appears only after that account is signed out, and a failed sign-out says so and can be retried. Reloading the page then shows the invitation again instead of waiting, and pressing Enter twice while accepting sends one request."
  },
  {
    "key": "users.resend-invite",
    "title": "An administrator resends a pending invitation",
    "expected": "With a trusted public origin, the intended recipient receives a new link on that site. Without it, no email is sent. Resending an invitation with roles requires full-directory Assign roles access even for a different sender.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "users.revoke-invite",
    "title": "An administrator revokes a pending invitation",
    "expected": "The invitation can no longer be redeemed by its intended recipient.",
    "permission": true
  },
  {
    "key": "users.actions-follow-grants",
    "title": "What an administrator may do to members follows their user grants",
    "expected": "A member with page access and only Users · View sees the member list and member details but is offered no invite, create, edit, disable, delete, reset-password, revoke-sessions or assign-role controls, and each of those requests sent directly is refused with 403 and changes nothing. An identity that also holds Users · Invite can invite a member, still without the other controls. A member without page access cannot open Users, even with directory access.",
    "permission": true
  },
  {
    "key": "users.self-and-last-admin",
    "title": "An administrator cannot delete themselves or disable the last superuser",
    "expected": "Deleting one's own account is refused with a message that self-deletion is not allowed, and disabling or deleting the last remaining superuser is refused as the last assignment; after that refusal the dialog keeps its reason, its confirm button can no longer be clicked and only Cancel closes it. Both accounts stay enabled and can still sign in.",
    "permission": true
  },
  {
    "key": "users.disabled-locked-out",
    "title": "A disabled member can no longer use the application",
    "expected": "After an administrator disables a member, that member cannot sign in, an existing session of theirs is refused on its next request, and a sharing rule naming them no longer gives them anything. After the account is enabled again, the member signs in and sees the same pages as before.",
    "permission": true
  },
  {
    "key": "users.invitation-link",
    "title": "An invitation link works only for the person invited and stays with its inviter",
    "expected": "Opening a valid invitation link without signing in shows the invitation and lets the invited person accept it; once accepted, revoked or expired, the same link shows that the invitation can no longer be used. Only the administrator who created the invitation can copy its link again; another administrator with the invite grant may resend it by email but is refused the link. A made-up token shows that the invitation does not exist.",
    "permission": true
  },
  {
    "key": "users.required-marks-create",
    "title": "An administrator sees which fields a new user requires",
    "expected": "In New user, Name, Email and Initial password show a red asterisk after the label, and assistive technology announces each field as required without reading the asterisk. A role scope required on creation shows the same red asterisk and its selector is announced as required. Username and optional role scopes have no asterisk and are not announced as required. Creating with the required fields empty shows the same field errors as before and creates nothing."
  },
  {
    "key": "users.required-marks-edit",
    "title": "An administrator sees which fields an existing user requires",
    "expected": "In Edit user, Name and Email show a red asterisk and are announced as required by assistive technology. Username has no asterisk, and a role scope that is required only on creation shows no asterisk and is not announced as required."
  },
  {
    "key": "users.required-marks-invite",
    "title": "An administrator sees which field an invitation requires",
    "expected": "In Invite users, Email addresses shows a red asterisk and assistive technology announces the field as required without reading the asterisk. The role selectors have no asterisk and are not announced as required."
  },
  {
    "key": "users.validation-language",
    "title": "An administrator corrects invalid user details in the interface language",
    "expected": "Required and invalid fields show guidance in the interface language even when the browser uses another language."
  }
]
```
