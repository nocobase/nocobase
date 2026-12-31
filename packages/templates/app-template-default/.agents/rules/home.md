# Homepage

Read this before changing the capability cards on the homepage under `client/pages/home/`.

## Capability cards

The cards come from `client/pages/home/capabilities.ts`, in list order, with their wording under `home.capabilities.<id>` in `client/locales/system/`. Every card leads to a real page: `routes` names its pages by route id, tried in order, the System settings page first and then the page that covers the same capability for everyone else, and a viewer sees the card only when one of them is registered and open to them. A plugin without a page of its own, such as one that only ships Agent Skills or extends other pages, gets no card.

The cards follow System settings: the same order as its menu with every plugin enabled, and, in `zh-CN` and `en-US`, the title of the menu entry the card's page belongs to. Pages in a collapsed suite share the suite's entry, so the agents card is titled AI. A capability without a System settings page, such as the knowledge base, comes after all of them. The descriptions may cover more than the settings page, such as the personal page a member is led to.

A plugin's card names its `packageName`. While the application has that plugin installed but not enabled, so none of the card's routes is registered, a viewer who may open System settings › Plugins sees the card in its place marked Not enabled, and it opens the enable command from `@nocobase/app-plugin-foundation/client/page-kit` instead of a page. `pnpm nocobase plugin register` turns it into an ordinary card. Nobody else sees it, and the homepage asks for the installed plugins only for those who may.

`tests/client/home.test.tsx` checks that every page a plugin's card names exists once its plugin is registered, and compares the cards' order and titles with the System settings menu.
