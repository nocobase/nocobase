---
function: Appearance
---

```json
[
  {
    "key": "configuration-page.appearance",
    "title": "An administrator changes the application's name and layout in System settings",
    "expected": "Opening Appearance in System settings shows the application branding, theme, layout and default language controls; the preview follows every unsaved change and stays beside the form while scrolling on a wide screen, Save stores them together without a restart, and after reloading the page the browser title and the sidebar show the new values; leaving with unsaved changes asks first."
  },
  {
    "key": "configuration-page.appearance-save-failure",
    "title": "An administrator's appearance changes cannot be saved",
    "expected": "The reason stands above the form and is scrolled into view, a setting whose value was refused says so under its own field, and every change stays in place to be saved again. Once the refused values, or all changes, are set back to what is in use, the reason is gone and does not return with the next change."
  },
  {
    "key": "configuration-page.brand-images",
    "title": "An administrator uploads the logos and the browser tab icon",
    "expected": "Each logo and the browser tab icon show a picture of the current image on a light or dark ground beside its address; Upload accepts a PNG, JPEG, WebP, SVG or ICO image of at most 2 MB and puts its address in the draft, while another file or a larger one is refused with a message and changes nothing; Save waits while an image is still uploading, and Discard, or typing another address meanwhile, keeps what was chosen instead of the upload's address; an address that is not a path or a web address, or an image that fails to load, is marked with a message. After saving, the sidebar, the browser tab and the sign-in page show the uploaded images, also when the application runs below a path such as /main/; an application without a configuration store or a disk keeps the address fields and turns Upload off with a note."
  },
  {
    "key": "configuration-page.brand-images-disk-change",
    "title": "An administrator changes the default storage disk after uploading a logo",
    "expected": "The logo and the browser tab icon uploaded before keep showing on every page, and a newly uploaded image shows as well."
  },
  {
    "key": "configuration-page.brand-watermark",
    "title": "An administrator replaces the brand watermark with an image of their own",
    "expected": "Brand watermark sits last among the six brand image fields, beside the browser tab icon, with no separate switch, and shows the built-in NocoBase watermark by default; after an image is uploaded or a path entered and saved, its picture, the live preview in light and dark, and the application's pages after reloading show that image faintly in place of the NocoBase watermark, without blocking clicks, also below a path such as /main/."
  },
  {
    "key": "configuration-page.brand-watermark-hide",
    "title": "An administrator hides the brand watermark",
    "expected": "After the watermark's address is cleared, or Hide the watermark is clicked, and the change is saved, the field reads Empty: no watermark, and neither the live preview nor the application's pages show any watermark after reloading, not even the NocoBase one."
  },
  {
    "key": "configuration-page.brand-watermark-reset",
    "title": "An administrator brings back the built-in brand watermark",
    "expected": "Reset to default on a hidden or replaced watermark, saved or not and even when config.yml turns the watermark off or names an image, shows the NocoBase watermark in the field and the live preview at once, and after saving and reloading the application's pages show the NocoBase watermark again."
  },
  {
    "key": "configuration-page.brand-watermark-upgrade",
    "title": "An operator upgrades an application whose watermark was turned off",
    "expected": "After upgrading, an application that turned the watermark off with watermark: false, in config.yml or on this page, still shows no watermark and the field reads Empty: no watermark; one that turned it on shows the NocoBase watermark; in either case, uploading an image, clearing it or Reset to default saves and stays so after reloading."
  },
  {
    "key": "configuration-page.preview",
    "title": "An administrator checks the preview in light and dark, with the sidebar expanded and collapsed",
    "expected": "The preview marks unsaved changes and switches between Light and Dark and between Expanded and Collapsed without changing the draft; it shows the browser tab with the icon and title, the logo for that scheme or, when a logo is missing or fails to load, the application name, and the sidebar style, entry and footer being edited. Changing the default color scheme brings the preview back to it. Every saved setting that can return to its default offers Reset to default on its label row."
  },
  {
    "key": "configuration-page.theme-colors",
    "title": "An administrator checks Appearance in an application whose theme has its own primary color",
    "expected": "The built-in watermark's picture shows the primary color the page is using; the live preview and the color scheme pictures show the primary color of the default theme being edited, its light one where they show Light and its dark one where they show Dark, whether the page itself is light or dark; with an unchanged theme they show the NocoBase blues."
  },
  {
    "key": "configuration-page.default-language",
    "title": "An administrator changes the default language",
    "expected": "Default language, in the first row of Appearance, offers only the languages the application has; after saving, people who never chose a language see the new one on their next page load without a restart, while someone who chose a language keeps it."
  },
  {
    "key": "configuration-page.appearance-permissions",
    "permission": true,
    "title": "A role is granted Appearance",
    "expected": "Roles and permissions lists Appearance under Application & appearance with its page, View and Change; a person without it sees no such entry and the API refuses them, with View alone every setting and Upload are disabled while the preview's Light, Dark, Expanded and Collapsed switches still work, and with Change they can upload images and save the name, theme, layout and default language."
  }
]
```
