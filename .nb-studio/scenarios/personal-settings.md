---
function: Personal settings
---

```json
[
  {
    "key": "personal-settings.concurrent-preferences",
    "title": "A user saves preferences from two tabs at once",
    "expected": "Both saves complete and the account has one value per key after refresh, with at most 200 keys."
  },
  {
    "key": "personal-settings.preferences",
    "title": "A signed-in user saves a personal preference",
    "expected": "The saved preference is restored for that account. Personal and system API keys cannot read, replace, or delete it.",
    "permission": true
  },
  {
    "key": "personal-settings.profile",
    "title": "A user updates their profile",
    "expected": "The account menu and reopened profile show the saved display name.",
    "permission": true
  },
  {
    "key": "personal-settings.change-password",
    "title": "A signed-in user changes their password",
    "expected": "After an administrator lowers the maximum, an incorrect current password is flagged under Current password and an overlong new password under New password. The correct existing password still allows the change. The new password works on the next sign-in and the previous password is rejected. With Sign out of other devices checked, the other devices are signed out while this one stays signed in and still shows as This device on Account & security, also after leaving and coming back, even when the server is briefly unavailable right after the change; when no other device is signed in, the option is not offered.",
    "permission": true
  },
  {
    "key": "personal-settings.security-dialog-discard",
    "title": "A user closes the password or display name dialog with unsaved changes",
    "expected": "Cancel, the close button, Escape and a click outside each ask before what was typed is dropped, and Keep editing returns to it unchanged. With nothing changed the dialog closes at once, and after a successful save it closes without asking. While a save is running, neither these nor the browser's Back button close the dialog, leave the page or ask."
  },
  {
    "key": "personal-settings.security-dialog-failure",
    "title": "A user's password or display name change is refused",
    "expected": "The dialog stays open with what was typed. A wrong current password, a new password that breaks the length rules and two new passwords that differ are each told under their own field, and changing either new password takes the last one away; any other failure stands above the first field."
  },
  {
    "key": "personal-settings.devices-sign-in-again",
    "title": "A user whose sign-in is too old opens their signed-in devices",
    "expected": "Instead of the device list, Account & security says to sign out and sign in again, without a Retry button; after signing in again, the device list shows.",
    "permission": false
  },
  {
    "key": "personal-settings.language",
    "title": "A user changes their display language",
    "expected": "The language list shows each language by its own full name, such as 简体中文, 繁體中文 and Bahasa Indonesia, without a region. The interface switches to the selected language, another open tab follows it, and it persists when the user reloads and signs in again."
  },
  {
    "key": "personal-settings.language-japanese",
    "title": "A user works in Japanese",
    "expected": "Japanese is offered in the language list; after choosing it, the home page, the sidebar, the account menu, personal settings, the Database page and the System settings breadcrumb, search box and back button are in Japanese, and text the application itself has not translated shows in the default language."
  },
  {
    "key": "personal-settings.language-russian",
    "title": "A user works in Russian",
    "expected": "Russian is offered in the language list; after choosing it, the home page, the sidebar, the account menu, personal settings, the Database page and the System settings breadcrumb, search box and back button are in Russian, and text the application itself has not translated shows in the default language."
  },
  {
    "key": "personal-settings.language-reload",
    "title": "A signed-in user reloads the application in their chosen language",
    "expected": "While the session loads, the page stays in the user's last language instead of briefly showing the default one, and choosing another language sends a single language update to the server."
  },
  {
    "key": "personal-settings.language-search",
    "title": "A user finds their language by searching the language list",
    "expected": "Typing part of a language's own name, its name in the current language or its code narrows the list to the matching languages, each shown by its own name and its name in the current language."
  },
  {
    "key": "personal-settings.language-failure",
    "title": "A user's language change cannot be saved",
    "expected": "The interface and the language picker stay in the previous language, and an error message in that language says the change was not completed."
  },
  {
    "key": "personal-settings.appearance",
    "title": "A user changes the appearance setting",
    "expected": "The chosen color mode and theme preset apply at once, another open tab follows them, and they are still selected when the user signs in on another browser."
  },
  {
    "key": "personal-settings.account-isolation",
    "title": "Two people take turns signing in on the same browser",
    "expected": "Each person sees their own language, color mode and theme preset after signing in, and a person who never chose them sees the application defaults instead of the previous person's choices.",
    "permission": true
  },
  {
    "key": "personal-settings.appearance-save-failure",
    "title": "A user's color mode changes cannot be saved while offline",
    "expected": "After several color mode choices fail to save, the page shows the last saved color mode again, with an error message, and a reload shows the same color mode."
  },
  {
    "key": "personal-settings.dialog",
    "title": "A user changes preferences in the personal settings dialog while the sidebar is collapsed",
    "expected": "The dialog shows the user's name and email above its menu, separated by a line; the menu shows its full labels without tooltips in the configured settings menu style, the change applies at once, and on a phone the dialog scrolls as one column with the close button in view."
  },
  {
    "key": "personal-settings.phone-back",
    "title": "A user goes back from a personal settings page on a phone",
    "expected": "The list of personal settings pages appears instead of another settings page."
  },
  {
    "key": "personal-settings.desktop-leave",
    "title": "A user leaves personal settings from the sidebar on a desktop",
    "expected": "The sidebar header shows a back arrow with the full title Personal settings, lined up with the avatar beside the user's name and email below it; clicking it returns to the page the user left for personal settings, whether a main-menu page or one in another sidebar such as System settings, also after moving between personal settings pages or reloading, or to the home page when personal settings were opened directly."
  },
  {
    "key": "personal-settings.phone-leave",
    "title": "A user leaves personal settings from its list on a phone",
    "expected": "The back arrow to the left of the Personal settings title returns to the page the user left for personal settings, whether a main-menu page or one in another sidebar, also after a reload, or to the home page when personal settings were opened directly."
  }
]
```
