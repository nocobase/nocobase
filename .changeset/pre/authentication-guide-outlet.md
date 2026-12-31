---
'@nocobase/app-plugin-authentication': patch
---

Open the single sign-on, social sign-in, two-factor and passkey guides from System settings › Authentication again. "How to enable" changed the address but kept showing the settings page. An application that replaces or ejected the Authentication page has to place `<Outlet />` from `react-router` at the end of it to show the guides.
