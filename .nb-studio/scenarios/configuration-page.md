---
function: Interface and appearance
---

```json
[
  {
    "key": "configuration-page.appearance",
    "title": "An administrator changes the application's name and layout in System settings",
    "expected": "Opening Interface and appearance in System settings shows the application branding, theme, layout and default language controls; the preview follows every unsaved change and stays beside the form while scrolling on a wide screen, Save stores them together without a restart, and after reloading the page the browser title and the sidebar show the new values; leaving with unsaved changes asks first."
  },
  {
    "key": "configuration-page.brand-images",
    "title": "An administrator uploads the logos and the browser tab icon",
    "expected": "Each logo and the browser tab icon show a picture of the current image on a light or dark ground beside its address; Upload accepts a PNG, JPEG, WebP, SVG or ICO image of at most 2 MB and puts its address in the draft, while another file or a larger one is refused with a message and changes nothing; Save waits while an image is still uploading, and Discard, or typing another address meanwhile, keeps what was chosen instead of the upload's address; an address that is not a path or a web address, or an image that fails to load, is marked with a message. After saving, the sidebar, the browser tab and the sign-in page show the uploaded images, also when the application runs below a path such as /main/; an application without a configuration store or a disk keeps the address fields and turns Upload off with a note."
  },
  {
    "key": "configuration-page.preview",
    "title": "An administrator checks the preview in light and dark, with the sidebar expanded and collapsed",
    "expected": "The preview marks unsaved changes and switches between Light and Dark and between Expanded and Collapsed without changing the draft; it shows the browser tab with the icon and title, the logo for that scheme or, when a logo is missing or fails to load, the application name, and the sidebar style, entry and footer being edited. Changing the default color scheme brings the preview back to it. Every saved setting that can return to its default offers Reset to default on its label row."
  },
  {
    "key": "configuration-page.default-language",
    "title": "An administrator changes the default language",
    "expected": "Default language, in the first row of Interface and appearance, offers only the languages the application has; after saving, people who never chose a language see the new one on their next page load without a restart, while someone who chose a language keeps it."
  },
  {
    "key": "configuration-page.appearance-permissions",
    "permission": true,
    "title": "A role is granted Interface and appearance",
    "expected": "Roles and permissions lists Interface and appearance under Application & appearance with its page, View and Change; a person without it sees no such entry and the API refuses them, with View alone every setting and Upload are disabled while the preview's Light, Dark, Expanded and Collapsed switches still work, and with Change they can upload images and save the name, theme, layout and default language."
  }
]
```
