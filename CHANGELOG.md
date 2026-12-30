# Changelog

All notable changes to NocoBase 3 are documented in this file, one section per release: `nocobase-v3-beta/<date>.<n>` for a beta and `nocobase-v3/<date>.<n>` for a stable release. The versions each release published are on its GitHub Release, and every package's own changes are in its CHANGELOG.md.

## [nocobase-v3-beta/2026-12-30.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-30.1)

### 🎉 New Features

- **[Authentication]** Sign in with a passkey: register the preinstalled passkey plugin, add Passkey in System settings › Authentication, and everyone can manage their own passkeys in Account & security. ([#12627](https://github.com/nocobase/nocobase/pull/12627))
- **[Approvals]**
  - Approval extensions can group several review steps and show the form for a selected task. ([#12641](https://github.com/nocobase/nocobase/pull/12641))
  - Approval steps added by a plugin can offer events that run when the step starts and ends. ([#12680](https://github.com/nocobase/nocobase/pull/12680))
  - Show an approval version's events and their code read-only in the community edition, and support building approvals assigned to department leaders and superiors. ([#12681](https://github.com/nocobase/nocobase/pull/12681))

### 🚀 Improvements

- **[Approvals]**
  - Approvals no longer includes its deprecated extension interfaces. Upgrade Approvals and Approvals Pro together, and update custom approval extensions that still use them. ([#12569](https://github.com/nocobase/nocobase/pull/12569))
  - Approvals show the steps an extension runs side by side as one group in the flow diagram, progress, activity and expected path, with the group's actual result, and people with pending tasks at several steps can tell them apart and switch between them without losing what they typed. ([#12647](https://github.com/nocobase/nocobase/pull/12647))
  - Administrators can grant separate permissions to design approval flows, edit code, and publish versions. ([#12671](https://github.com/nocobase/nocobase/pull/12671))
- **[App templates]** Simplify the home page purchase order example prompt to focus on suppliers, purchase orders, line items, and summary cards instead of approvals and notifications. ([#12657](https://github.com/nocobase/nocobase/pull/12657))

### 🐛 Bug Fixes

- **[Departments]**
  - Department changes saved by one server are no longer overwritten by another server that was paused for a while; the late save asks you to try again. ([#12650](https://github.com/nocobase/nocobase/pull/12650))
  - Offer actions added by other plugins, such as an import, on Departments & members before the first department exists. ([#12690](https://github.com/nocobase/nocobase/pull/12690))
- **[App templates]** Fix the sidebar covering the page in right-to-left languages, and mirror the header, the phone's navigation drawer and the Agent panel. ([#12653](https://github.com/nocobase/nocobase/pull/12653))
- **[Approvals]**
  - Approval checks now block activation when a step cannot run a configured hook and suggest supported alternatives. ([#12654](https://github.com/nocobase/nocobase/pull/12654))
  - Approval hooks now identify system actions correctly and include field changes saved by plugin steps. ([#12655](https://github.com/nocobase/nocobase/pull/12655))
  - Scoped API keys need document view permission to read approval documents, timelines and attachments and cannot act as participants. ([#12695](https://github.com/nocobase/nocobase/pull/12695))
  - Approval attachments now respect field permissions when you upload, download, or reuse a file. ([#12696](https://github.com/nocobase/nocobase/pull/12696))
- **[Agent runner]**
  - Conversation progress and replies keep appearing when an individual activity upload repeatedly times out. ([#12677](https://github.com/nocobase/nocobase/pull/12677))
  - Report that Claude Code refuses to run as root, stop retrying runs whose tool quota is used up, and tell Codex connection failures from sign-in failures. ([#12678](https://github.com/nocobase/nocobase/pull/12678))
  - Headings, tables and lists in saved agent replies keep their formatting when the text follows a tool step. ([#12679](https://github.com/nocobase/nocobase/pull/12679))

## [nocobase-v3-beta/2026-12-28.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-28.2)

### 🎉 New Features

- **[App foundation]** Add a Community-only Edition and support page to `@nocobase/app-plugin-foundation` with links to upgrade or contact NocoBase, and allow partners to pass their referral code via `NOCOBASE_PARTNER_CODE`. ([#12623](https://github.com/nocobase/nocobase/pull/12623))

### 🚀 Improvements

- **[Server]** Sign-in settings, inbox messages, agent usage filters and approval lists load faster as data grows. ([#12629](https://github.com/nocobase/nocobase/pull/12629))
- **[Interface]** API key lists and the other settings lists now show the same table headings as Users, with clearer status badges and a card layout for API keys on phones. ([#12630](https://github.com/nocobase/nocobase/pull/12630))
- **[Departments]** Keep the search of Departments & members after choosing a result, refreshing or going back, with the chosen department or person marked among the results. ([#12631](https://github.com/nocobase/nocobase/pull/12631))
- **[Configuration]** Read environment variables of plugin settings as the type of the setting's default, so switches and numbers no longer arrive as text, and show a missing demo reset passphrase under its field. ([#12639](https://github.com/nocobase/nocobase/pull/12639))

### 🐛 Bug Fixes

- **[App templates]** Fixed quality and performance test data startup on isolated PostgreSQL databases and added missing performance page parameters in the default template. ([#12635](https://github.com/nocobase/nocobase/pull/12635))
- **[Configuration]** The configuration example now shows only the protocol, host and port of provider URLs to keep credentials private. ([#12636](https://github.com/nocobase/nocobase/pull/12636))
- **[Departments]** On a phone, a located member's card in Departments & members stays fully in sight while it is highlighted. ([#12637](https://github.com/nocobase/nocobase/pull/12637))
- **[Notifications]** Fixed an issue that blocked notification and inbox installation and upgrades on SQL Server. ([#12638](https://github.com/nocobase/nocobase/pull/12638))
- **[Agent runner]** The runner now retries cleanup of read-only directories it owns and continues collecting expired workspaces when a directory cannot be removed. ([#12642](https://github.com/nocobase/nocobase/pull/12642))

## [nocobase-v3-beta/2026-12-28.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-28.1)

### 🎉 New Features

- **[Approvals]** The approval center shows each list beside the selected approval, with approvals grouped in the sidebar, keyboard navigation and printing. ([#12568](https://github.com/nocobase/nocobase/pull/12568))
- **[Authentication]**
  - Manage every way to sign in on one two-pane Authentication settings page, turn password sign-in off without a restart, and never turn off the last way to sign in by mistake. ([#12579](https://github.com/nocobase/nocobase/pull/12579))
  - Turn on two-factor authentication with one switch in the Authentication settings, and let people set it up with an authenticator app and backup codes on Account and security. ([#12587](https://github.com/nocobase/nocobase/pull/12587))
- **[Interface]** On phones, drag side drawers and bottom panels toward their edge to close them, and go back from an inbox message to the inbox list. ([#12589](https://github.com/nocobase/nocobase/pull/12589))
- **[Configuration]** Support zero-template server and client plugin configuration, field-aggregated server rules, typed client configuration reads, and a high-level settings route facade. ([#12612](https://github.com/nocobase/nocobase/pull/12612))
- **[Departments]** Reuse department pages in custom workspaces, save related directory changes together, and use improved member and job-title controls on desktop and mobile. ([#12618](https://github.com/nocobase/nocobase/pull/12618))

### 🚀 Improvements

- **[Approvals]**
  - Approval plugins can update requests, route them by step results, and place drafts in the applicant’s Waiting for me list. ([#12533](https://github.com/nocobase/nocobase/pull/12533))
  - Waiting for me now separates approvals to submit from those to revise, and Activity shows the progress of steps added by plugins. ([#12538](https://github.com/nocobase/nocobase/pull/12538))
  - Plugins can customize how approval definitions are edited, reviewed, activated and deleted by registering hooks instead of subclassing the management service. ([#12567](https://github.com/nocobase/nocobase/pull/12567))
  - Approval steps added by plugins can name people per environment, explain why they ended a request in each reader's language and keep every earlier visit in Activity. ([#12570](https://github.com/nocobase/nocobase/pull/12570))
  - List approvals someone was asked to fill in and submit under Drafts in Started by me, marked To submit and counted in red, instead of under Returned. ([#12617](https://github.com/nocobase/nocobase/pull/12617))
- **[Interface]**
  - Show the same required asterisk after the label in every form, and mark the required fields when adding a coding tool price rule. ([#12549](https://github.com/nocobase/nocobase/pull/12549))
  - Show page titles in System settings and Personal settings at a smaller, consistent size on phones. ([#12553](https://github.com/nocobase/nocobase/pull/12553))
  - Show the API key, AI usage, plugin and approval management lists on the page background instead of a white panel, matching the other lists. ([#12576](https://github.com/nocobase/nocobase/pull/12576))
  - Users and Runtimes now say clearly whether there is no data yet, nothing matches the filters or the list failed to load, with Clear filters or Retry right under the message. ([#12577](https://github.com/nocobase/nocobase/pull/12577))
  - Ask before closing the password, display name and invite users dialogs with unsaved input, show failed saves above the form, and show approval times in the interface language. ([#12592](https://github.com/nocobase/nocobase/pull/12592))
- **[App templates]** Bring the inbox and More icons closer together in the header on phones, with the unread count always fully visible. ([#12551](https://github.com/nocobase/nocobase/pull/12551))
- **[Demo mode]**
  - Hide Sign out in the account menu for visitors that Demo Mode signed in automatically. ([#12552](https://github.com/nocobase/nocobase/pull/12552))
  - Demo sites can enable passphrase-protected data resets and automatically sign visitors in on guest pages. ([#12573](https://github.com/nocobase/nocobase/pull/12573))
- **[Departments]** Sort department members and job titles across all pages, and find row actions, including why a used job title cannot be deleted, in one menu. ([#12578](https://github.com/nocobase/nocobase/pull/12578))
- **[Client]** Download less JavaScript before the first page by loading Mail, inbox and Approvals code when it is first used, and show Agent usage figures before the charts load. ([#12593](https://github.com/nocobase/nocobase/pull/12593))
- **[Notifications]** Show why a notification delivery failed and how to fix it, in the delivery log, the delivery details and the result of a test send. ([#12595](https://github.com/nocobase/nocobase/pull/12595))
- **[Permissions]** Simplify the role and API key permission editor with neutral risk tooltips, true select-all checkboxes, and shorter action labels. ([#12624](https://github.com/nocobase/nocobase/pull/12624))

### 🐛 Bug Fixes

- **[Departments]** Ask before browser Back discards unsaved changes in department, member and job title forms, and close the form after Discard on a phone. ([#12482](https://github.com/nocobase/nocobase/pull/12482))
- **[Approvals]**
  - Managers can bypass failing hooks when terminating approvals, duplicate decisions reuse the first result, unused flows no longer leave drafts and attachments behind, and validation identifies unknown options. ([#12531](https://github.com/nocobase/nocobase/pull/12531))
  - On a phone, going back from an approval returns to the same place in the list, one more Back leaves the list, and the entries of the More menu no longer wrap. ([#12585](https://github.com/nocobase/nocobase/pull/12585))
- **[Interface]**
  - Line up the settings search and the Mail folders with the sidebar menu, and the phone settings list's back arrow and title with its entries, and show a hand on Mail's searchable lists until they open. ([#12554](https://github.com/nocobase/nocobase/pull/12554))
  - Mail settings no longer shows zero accounts, templates or labels when they fail to load, and every settings list now tells no records, no matches and a failed load apart, with Clear filters or Retry where they help. ([#12582](https://github.com/nocobase/nocobase/pull/12582))
- **[App host]** Applications can start when reclaimable file cache provides enough memory in a Linux container. ([#12561](https://github.com/nocobase/nocobase/pull/12561))
- **[Agents]** Clear old quota records on a runtime to resume a tool paused at its quota threshold, without changing the threshold. ([#12586](https://github.com/nocobase/nocobase/pull/12586))
- **[App templates]** Show the error for an empty password on the sign-in page below the input instead of inside it. ([#12590](https://github.com/nocobase/nocobase/pull/12590))
- **[Demo mode]** Daily demo data resets now continue to run at the scheduled time after an application restart. ([#12591](https://github.com/nocobase/nocobase/pull/12591))
- **[Notifications]** Fix the missing link to the setting that fixes a failed notification delivery, and show a channel test that will be retried as a warning instead of an error. ([#12597](https://github.com/nocobase/nocobase/pull/12597))
- **[Deployment]** New applications use Node.js 24.24.0 in Docker by default, and new Solution images include this version or later. ([#12606](https://github.com/nocobase/nocobase/pull/12606))
- **[Knowledge base]** Knowledge indexing updates, rebuilds and retries now return HTTP 400 and identify `expectedRevision` when its format is invalid. ([#12622](https://github.com/nocobase/nocobase/pull/12622))
- **[Server]** Fixed security vulnerabilities affecting HTTP requests, LDAP sign-in, mail processing and agent sessions. ([#12625](https://github.com/nocobase/nocobase/pull/12625))
- **[API keys]** Keep the search box, filters and New system key button on the API keys pages when a search fails, and ask before leaving unsaved changes to the Authentication settings. ([#12626](https://github.com/nocobase/nocobase/pull/12626))

## [nocobase-v3-beta/2026-12-24.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-24.2)

### 🎉 New Features

- **[Create app]** Create an Enterprise tenant app with `--template tenant` or include multiple portals with `--template tenant+multi-portal`. ([#12555](https://github.com/nocobase/nocobase/pull/12555))

### 🐛 Bug Fixes

- **[Interface]**
  - Refine the sidebar back header spacing so titles such as Personal settings fit without truncation, and step back across alternate sidebars in order while keeping the return target across page reloads. ([#12557](https://github.com/nocobase/nocobase/pull/12557))
  - Fixed the action buttons at the bottom of some dialogs, such as editing a model price and adding a runtime, being shorter than in other dialogs. ([#12558](https://github.com/nocobase/nocobase/pull/12558))

## [nocobase-v3-beta/2026-12-24.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-24.1)

### 🎉 New Features

- **[Agents]** Add CLI access settings under System settings › AI › CLI so administrators can enable external CLI access (off by default), enforce read-only mode, customize the command and display names at runtime, and control open modules. ([#12537](https://github.com/nocobase/nocobase/pull/12537))

### 🚀 Improvements

- **[Interface]**
  - Column headings now look the same across the settings lists, notification templates show a missing channel as a warning icon with a tooltip, and the plugins list no longer repeats its enabled counts inside the table. ([#12543](https://github.com/nocobase/nocobase/pull/12543))
  - Show a required asterisk after the label of required fields in the department, model price, password, display name, mail template and mail label forms. ([#12544](https://github.com/nocobase/nocobase/pull/12544))
  - Open the right-side drawers for adding agents, editing members and viewing scheduled runs at one consistent width and title size, and align the run timeline with the rest of the drawer. ([#12550](https://github.com/nocobase/nocobase/pull/12550))
- **[Mailboxes]** Open large mailboxes and turn their pages faster, with quicker Inbox, Drafts and Unread counts. ([#12545](https://github.com/nocobase/nocobase/pull/12545))
- **[Files]** File storage settings use the standard tables, with check actions in the page header and row menus and a clearer disk details page. ([#12548](https://github.com/nocobase/nocobase/pull/12548))

### 🐛 Bug Fixes

- **[Notifications]** Require the password again when changing the SMTP host, port, or TLS setting of a notification channel. ([#12514](https://github.com/nocobase/nocobase/pull/12514))
- **[Approvals]** Approval publishers can activate versions and change submissions in Approval management, while agents, scoped keys and the remote CLI can no longer do so. ([#12536](https://github.com/nocobase/nocobase/pull/12536))
- **[Mailboxes]** Make the dropdowns of the Mailboxes filters and the user role field as wide as the field they open from. ([#12546](https://github.com/nocobase/nocobase/pull/12546))

## [nocobase-v3-beta/2026-12-23.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-23.2)

### 🎉 New Features

- **[Authentication]** Turn username sign-in, command line sign-in and API keys on or off on the Authentication settings page, show configured sign-in methods on the sign-in page without code changes, and send notifications to WeCom groups. ([#12440](https://github.com/nocobase/nocobase/pull/12440))
- **[Approvals]**
  - Approvers can be the leaders or members of the applicant's own department or of one several levels above it, and a preview explains how each person was found. ([#12461](https://github.com/nocobase/nocobase/pull/12461))
  - Plugins can add approval steps that wait for a result and show their progress in the approval center. ([#12466](https://github.com/nocobase/nocobase/pull/12466))
- **[App templates]** Applications created from the default template can be used in Japanese: navigation, System settings, sign-in pages, the homepage and the Database page are translated. ([#12468](https://github.com/nocobase/nocobase/pull/12468))
- **[Mailboxes]** Add common mail services such as Gmail, iCloud Mail and QQ Mail from a preset, see their names in your language, and learn which password to enter when connecting a mailbox. ([#12471](https://github.com/nocobase/nocobase/pull/12471))
- **[Agents]** Applications can ship skills that update with each upgrade, while skills you changed are left alone and offer the new version to compare and take. ([#12473](https://github.com/nocobase/nocobase/pull/12473))

### 🚀 Improvements

- **[Languages]** The settings and pages of all built-in plugins, the plugin list, and account emails are available in twelve languages, with more natural Japanese, Korean and Russian, and API key reminders arrive in each person's own language. ([#12418](https://github.com/nocobase/nocobase/pull/12418))
- **[Authentication]** The guides for social sign-in and single sign-on write prompts for the current authenticator configuration, with working code for Feishu, DingTalk and WeCom. ([#12472](https://github.com/nocobase/nocobase/pull/12472))
- **[Approvals]**
  - Check approvals without importing them and use approvals versions enable to select a reviewed version. ([#12478](https://github.com/nocobase/nocobase/pull/12478))
  - Withdraw an approval to change and resubmit it on the same document, or cancel it for good, and find withdrawn and returned approvals under "To revise" in "Waiting for me". ([#12490](https://github.com/nocobase/nocobase/pull/12490))
  - Approval extensions can now check and filter people for each task and keep separate lists for each environment. ([#12495](https://github.com/nocobase/nocobase/pull/12495))
  - Shorten the status of approvals waiting for their applicant to "Withdrawn" and "Returned". ([#12508](https://github.com/nocobase/nocobase/pull/12508))
- **[App templates]**
  - Give the phone header more room: borderless inbox and More buttons, a smaller avatar and a short Demo Mode label. ([#12481](https://github.com/nocobase/nocobase/pull/12481))
  - Move back navigation into the sidebar header and beside mobile settings directory titles, give workspace action buttons and a softer borderless settings search full width, and show the sidebar top divider only while scrolling. ([#12500](https://github.com/nocobase/nocobase/pull/12500))
- **[Client]** Show pages sooner by downloading plugin editors and the chat runtime only when they are used, and only your own language. ([#12485](https://github.com/nocobase/nocobase/pull/12485))
- **[Knowledge base]** Applications using Agents or Knowledge now ship smaller deployment archives while retaining PPTX text extraction. ([#12487](https://github.com/nocobase/nocobase/pull/12487))

### 🐛 Bug Fixes

- **[Approvals]**
  - Approval center lists can clear the approval filter and search in one step, show amounts as the approval page does, name a linked approval instead of its key, and return from an approval to where the list was left; approval titles include the applicant's name. ([#12380](https://github.com/nocobase/nocobase/pull/12380))
  - Use consistent Traditional Chinese terms for sequential approvals and requests, and make the French status clear when a request is returned for changes. ([#12458](https://github.com/nocobase/nocobase/pull/12458))
  - List approvals of every version by default on an approval's Items tab, show each approval's version on phones, and center the title when there is no category. ([#12465](https://github.com/nocobase/nocobase/pull/12465))
  - Approval permissions now appear only under System settings in the role editor, and the review before saving counts each permission and high-risk permission once. ([#12477](https://github.com/nocobase/nocobase/pull/12477))
  - Simplified Chinese approval notifications and inbox actions now use the same wording as the approval page. ([#12496](https://github.com/nocobase/nocobase/pull/12496))
  - Large approval lists load more efficiently, task searches match % and _ literally, and detail pages stop refreshing when hooks stall. ([#12502](https://github.com/nocobase/nocobase/pull/12502))
  - Approval filters and the list of approvals you can start load faster when many flows are configured. ([#12532](https://github.com/nocobase/nocobase/pull/12532))
- **[Languages]** Show full language names such as 简体中文, 繁體中文 and Bahasa Indonesia in the language menu instead of names with a region or country. ([#12483](https://github.com/nocobase/nocobase/pull/12483))
- **[Interface]** Fix unclear dialogs, duplicate create buttons and error messages across settings pages, ask before typed input is discarded, and make it clear whom a data rule applies to. ([#12484](https://github.com/nocobase/nocobase/pull/12484))
- **[Scheduler]** Fixed recurring missing-handler errors from obsolete schedules after upgrading Scheduler from 1.x. ([#12486](https://github.com/nocobase/nocobase/pull/12486))
- **[Permissions]** Changing the View scope of a role or API key no longer widens the scope of other actions, and the confirmation of a role lists every scope that changes. ([#12491](https://github.com/nocobase/nocobase/pull/12491))
- **[Authentication]** Show linked accounts above the signed-in devices on the Account and security page, with each provider's translated name and own icon. ([#12492](https://github.com/nocobase/nocobase/pull/12492))
- **[Demo mode]** Fixed a bug that let quick sign-in visitors import, clear or reset demo data and change demo settings. ([#12493](https://github.com/nocobase/nocobase/pull/12493))
- **[Agents]** Keep a chat message that could not be sent while the agent was replying, with its files, after the page is reloaded, so it can be sent again or discarded. ([#12494](https://github.com/nocobase/nocobase/pull/12494))

## [nocobase-v3-beta/2026-12-23.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-23.1)

### 🎉 New Features

- **[Agent runner]** The agent runner installs a code host's official CLI (gh, glab, gt or gitee) the first time a run needs one the machine lacks, reports each CLI's state to the application, and adds `nocobase-runner host-tools install` for installing them ahead of time. ([#12391](https://github.com/nocobase/nocobase/pull/12391))
- **[Template print]** Server plugins can inspect Word templates and generate DOCX files with formatted dates, amounts and repeating rows. ([#12402](https://github.com/nocobase/nocobase/pull/12402))
- **[Notifications]** The notification delivery log can show the business record a notification is about, such as an order number, link it to the record's page and find deliveries by it. ([#12405](https://github.com/nocobase/nocobase/pull/12405))
- **[App templates]** The homepage shows administrators the capabilities whose plugin is installed but not enabled, such as Knowledge base, Mailboxes and Approvals, marked Not enabled, and opens the command that enables them; the cards follow the order and titles of System settings, and AI and Appearance now lead administrators there. ([#12409](https://github.com/nocobase/nocobase/pull/12409))
- **[Approvals]** Approval hooks can declare how functions run and limit how long each call waits. ([#12414](https://github.com/nocobase/nocobase/pull/12414))
- **[Authentication]** Turn sign-in methods on or off and add social or OIDC providers in the application configuration, without a restart. ([#12434](https://github.com/nocobase/nocobase/pull/12434))
- **[CLI]** Register a plugin's configuration together with the plugin when running `plugin register`, so enabling Mailboxes no longer stops the application from starting. ([#12435](https://github.com/nocobase/nocobase/pull/12435))
- **[App foundation]** The Plugins page marks the project's own and third-party plugins and can filter plugins by source. ([#12449](https://github.com/nocobase/nocobase/pull/12449))

### 🚀 Improvements

- **[Approvals]**
  - Community deployments are smaller and reuse saved approval scripts after a restart. ([#12379](https://github.com/nocobase/nocobase/pull/12379))
  - Polish Chinese and English interface copy and unify terminology across Approvals. ([#12392](https://github.com/nocobase/nocobase/pull/12392))
  - Plugins can add buttons beside the title of an approval document. ([#12412](https://github.com/nocobase/nocobase/pull/12412))
  - Approvals consistently say "Use this version" when choosing a version, and show versions that already have submissions as "Used" instead of "Frozen". The people picker says "Add people" instead of "Add condition". ([#12457](https://github.com/nocobase/nocobase/pull/12457))
- **[Mailboxes]**
  - Preinstall the Mailboxes plugin without enabling it by default in new applications; register it on demand when two-way mailbox sync or team mail is needed. ([#12388](https://github.com/nocobase/nocobase/pull/12388))
  - Show each message in the Mail list on three compact lines so about twice as many fit at once, name recipients on mail you sent, and mark each message's account with a color in All accounts. ([#12394](https://github.com/nocobase/nocobase/pull/12394))
  - Move the Mailboxes pages to `/mailboxes`, `/mailboxes/team` and `/mailboxes/accounts`; old `/mail`, `/mail/team` and `/mail/accounts` links, including OAuth return addresses, open the new pages with their query and hash, while the Mail APIs, the OAuth callback and Provider webhooks keep their addresses. ([#12398](https://github.com/nocobase/nocobase/pull/12398))
  - Put Compose beside Back in the Mail sidebar, ask for a recipient only when sending, stop marking an untouched new message as unsaved, and name the account on list rows only when several mailboxes are connected. ([#12463](https://github.com/nocobase/nocobase/pull/12463))
- **[Departments]** Departments now uses the same tabs as the other System settings pages and keeps standard control sizes on phones, in both the default and the compact theme. ([#12396](https://github.com/nocobase/nocobase/pull/12396))
- **[App templates]**
  - Show the NocoBase slogan "Build with AI. Build on NocoBase." on the homepage, the sign-in brand panel, and the collapsed sidebar footer, with the panel's cards describing what NocoBase provides. ([#12400](https://github.com/nocobase/nocobase/pull/12400))
  - The Default template can now prepare repeatable test accounts and large datasets in isolated local instances. ([#12429](https://github.com/nocobase/nocobase/pull/12429))
  - Show Back and the settings search on one row above the System settings menu, leaving more room for the menu on desktops and phones. ([#12441](https://github.com/nocobase/nocobase/pull/12441))
- **[Agents]**
  - Show a plus on every New conversation button in agent chat, and name it on hover in the side panel's conversation list. ([#12407](https://github.com/nocobase/nocobase/pull/12407))
  - Search and filter conversations from icons beside the list's title, and see how many need you or are in progress on their tabs. ([#12408](https://github.com/nocobase/nocobase/pull/12408))
  - My conversations opens the latest conversation that needs you, or the latest one, as soon as you enter it on a desktop. ([#12444](https://github.com/nocobase/nocobase/pull/12444))
- **[Interface]**
  - Unify System settings page headers, refresh buttons, and mobile filter sheets across core plugins. ([#12416](https://github.com/nocobase/nocobase/pull/12416))
  - Unify mobile filter sheets into swipeable bottom drawers with a centered header and persistent Clear filters and Done actions. ([#12417](https://github.com/nocobase/nocobase/pull/12417))
- **[Table settings]** Table settings confirm each automatic save with a toast, offer Retry when a save fails, and no longer show a Done button that suggested a manual save. ([#12447](https://github.com/nocobase/nocobase/pull/12447))
- **[Notifications]** Mark a message read when it is opened from the top bar or a link, and make the inbox list more compact, with more messages loading as you scroll. ([#12448](https://github.com/nocobase/nocobase/pull/12448))
- **[Knowledge base]** Requests stay responsive during session cleanup, and large knowledge lists, skill histories and conversations load faster. ([#12450](https://github.com/nocobase/nocobase/pull/12450))
- **[Permissions]**
  - API keys and agents can be given operations that were reserved for people, such as managing roles, accounts and approval flows. Risky ones are labeled Sensitive or High risk, are never selected automatically, not even by a template, and high-risk ones ask for confirmation. ([#12455](https://github.com/nocobase/nocobase/pull/12455))
  - Show the Roles & permissions and API keys pages in Japanese when the interface language is Japanese. ([#12464](https://github.com/nocobase/nocobase/pull/12464))

### 🐛 Bug Fixes

- **[Client]** Opening the approval center now shows Waiting for me instead of an empty page, and Back no longer returns to the empty page. ([#12374](https://github.com/nocobase/nocobase/pull/12374))
- **[Approvals]**
  - Approval versions are switched with **Use this version** in every language, uploads from several tabs no longer claim the approval is being changed, and expired unsaved attachments no longer use up the 50-file upload limit. ([#12384](https://github.com/nocobase/nocobase/pull/12384))
  - Show the titles of approver types such as department leaders on the approval flow diagram, and explain that previewing users needs permission to view users. ([#12415](https://github.com/nocobase/nocobase/pull/12415))
- **[Interface]** System settings: the sign-in preview is titled "Sign-in page contents", the system key and MCP module searches can be cleared in one click, "Reset to default" is visible without hovering, and the department page size menu matches the Users list. ([#12385](https://github.com/nocobase/nocobase/pull/12385))
- **[Departments]**
  - Departments & members and Job titles no longer flash the list and its actions before showing the empty state when there are no departments or job titles yet. ([#12390](https://github.com/nocobase/nocobase/pull/12390))
  - Job titles now offer search, the enabled/disabled filter and each job title's department count on wide screens too, and a search or filter that finds nothing can be cleared at any window width. ([#12393](https://github.com/nocobase/nocobase/pull/12393))
  - Departments & members now names the current department in the list toolbar, keeps it through a search without matches with a single Clear search message, and warns about becoming unassigned only when an edit removes every department. ([#12397](https://github.com/nocobase/nocobase/pull/12397))
  - Size the department member list's columns by their content and keep the Head and Disabled badges on the name's line. ([#12454](https://github.com/nocobase/nocobase/pull/12454))
- **[Database]**
  - Fixed type errors when compiling database relation queries with TypeScript 7.1.2. ([#12403](https://github.com/nocobase/nocobase/pull/12403))
  - Oracle filters and SQL Server foreign keys now respect their settings, and upgrades check the configured database and Linux compatibility before proceeding. ([#12427](https://github.com/nocobase/nocobase/pull/12427))
- **[CLI]**
  - Fixed production builds of dev-local apps that include local plugins under `packages/*`. ([#12404](https://github.com/nocobase/nocobase/pull/12404))
  - After this security update, MySQL 8 connections and backups can fail on first login or after restart without TLS, so enable verified TLS or set `driverOptions.allowPublicKeyRetrieval: true` only on trusted networks. ([#12419](https://github.com/nocobase/nocobase/pull/12419))
- **[App foundation]**
  - System settings › Plugins and `plugin inspect` no longer report Scheduled jobs as only partly enabled, and re-registering a plugin no longer adds back a command entry it has deprecated. ([#12406](https://github.com/nocobase/nocobase/pull/12406))
  - Say when a model service cannot be reached instead of marking its API key as wrong, make the sign-in guides and password recovery settings easier to read, and keep knowledge searches from waiting for indexing. ([#12438](https://github.com/nocobase/nocobase/pull/12438))
- **[Agents]**
  - Fix saving a Chat Agent as your own default, let members who may only view users open user details from the list, and let people change their display name in personal settings. ([#12422](https://github.com/nocobase/nocobase/pull/12422))
  - Agent conversations and knowledge index rebuilds recover from temporary failures, and background tasks report errors more reliably. ([#12424](https://github.com/nocobase/nocobase/pull/12424))
- **[API keys]** API keys sent in a custom header no longer pass as a sign-in or read the permission catalogue, editing a key keeps its automatic idle disabling, sessions are no longer lost or prolonged by mistake, and malformed LDAP names no longer match. ([#12423](https://github.com/nocobase/nocobase/pull/12423))
- **[Agent runner]** Codex sessions and tasks can now use personal skills installed on the runner alongside skills supplied by the application. ([#12425](https://github.com/nocobase/nocobase/pull/12425))
- **[Server]** Fixed incorrect permission previews, inconsistent API errors, stalled background work and installation failures. ([#12436](https://github.com/nocobase/nocobase/pull/12436))
- **[App templates]**
  - Import the isolated test data into applications whose plugins write their own records at startup. ([#12439](https://github.com/nocobase/nocobase/pull/12439))
  - Line up the counts and expand arrows of every sidebar menu level at the right edge, and leave more room for the names in nested submenus. ([#12445](https://github.com/nocobase/nocobase/pull/12445))
- **[Table settings]**
  - Keep the Table settings button in place when switching between lists instead of letting it disappear and come back. ([#12442](https://github.com/nocobase/nocobase/pull/12442))
  - Fixed table settings occasionally losing a change when several settings are changed in quick succession. ([#12460](https://github.com/nocobase/nocobase/pull/12460))
- **[Notifications]** Fix misaligned text, icons and badges in the channel, notification template and delivery log tables of the notification settings page. ([#12443](https://github.com/nocobase/nocobase/pull/12443))
- **[Configuration]** Show the theme's own primary color in the watermark picture, live preview and color scheme pictures on the Appearance page. ([#12446](https://github.com/nocobase/nocobase/pull/12446))
- **[Permissions]** Fix the error when creating or saving a system API key after selecting all business operations or the Agents and skills permissions. ([#12452](https://github.com/nocobase/nocobase/pull/12452))
- **[Scheduler]** Show task names and descriptions on the Schedules page in the new language as soon as you switch the interface language, without reloading the page. ([#12456](https://github.com/nocobase/nocobase/pull/12456))

## [nocobase-v3-beta/2026-12-20.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-20.1)

### 🎉 New Features

- **[Scheduler]** Schedules now lists every scheduled job a plugin shows to administrators, keeps a job that does not allow overlap to one run across instances, records every run with its trigger and duration, keeps history within configurable limits, and lets managers run or retry jobs whose code allows it. ([#12326](https://github.com/nocobase/nocobase/pull/12326))
- **[Client]**
  - Support composing the main application sidebar menu with shared primitives in `@nocobase/app-client`, optional built-in workspace pages, and cross-surface promotion of System settings pages. ([#12329](https://github.com/nocobase/nocobase/pull/12329))
  - Applications can rearrange, group, separate and hide the header's buttons and the account menu's entries with a plain JSON configuration, and add their own account menu entries. ([#12332](https://github.com/nocobase/nocobase/pull/12332))
  - A business module can declare its own left sidebar on its route, with Back to the previous page, a primary action and footer shortcuts, instead of nesting a second sidebar in its page. ([#12334](https://github.com/nocobase/nocobase/pull/12334))
  - A module with its own sidebar can now fill it with navigation built from its data, such as folders, labels or a conversation history, while keeping Back, its primary action and footer shortcuts. ([#12337](https://github.com/nocobase/nocobase/pull/12337))
- **[Approvals]** Register the preinstalled Approvals plugin to create versioned request forms and review requests in the approval center. ([#12331](https://github.com/nocobase/nocobase/pull/12331))
- **[Mailboxes]** Mail now has its own sidebar with Compose, accounts, folders, labels and links to Team mailboxes, Mail settings and Mail administration, and My mailboxes moves from personal settings to Mail settings. ([#12344](https://github.com/nocobase/nocobase/pull/12344))
- **[Departments]** New Default applications place Departments below User management and include member and job title management and an Edit action in the department tree. ([#12346](https://github.com/nocobase/nocobase/pull/12346))

### 🚀 Improvements

- **[Interface]**
  - Clarify the Chinese copy of the invitation dialog, Account and security, Notifications and My mailboxes, and show a pointer cursor on the "Go to Preferences" and "Show runs" links. ([#12300](https://github.com/nocobase/nocobase/pull/12300))
  - Show Approvals (renamed from Approval center) and Mail in the main sidebar menu by default and make their top-right header buttons optional. ([#12360](https://github.com/nocobase/nocobase/pull/12360))
  - Order built-in workspace menu items consistently (Approvals, Mailboxes, Knowledge) after application pages and platform entry pages. ([#12361](https://github.com/nocobase/nocobase/pull/12361))
- **[Permissions]**
  - User, member, data rule and API key pickers now list 20 at a time with a Load more button, and New system key shows the default owner's name instead of a user ID. ([#12302](https://github.com/nocobase/nocobase/pull/12302))
  - The role permission editor lists System settings in the same order as the settings menu, shows each page's parent menu, and wraps operations without cutting them off. ([#12354](https://github.com/nocobase/nocobase/pull/12354))
- **[API keys]** API key rules can be set in config.yml or environment variables and managed with `nocobase config`; the Key rules page shows where each rule comes from and can restore it. ([#12308](https://github.com/nocobase/nocobase/pull/12308))
- **[Audit]** Set and lock a default audit log retention period that file destinations inherit at startup unless they have their own setting. ([#12310](https://github.com/nocobase/nocobase/pull/12310))
- **[Background jobs]** Developers can trigger a scheduled job once without changing its schedule, and overlapping runs are skipped by default. ([#12324](https://github.com/nocobase/nocobase/pull/12324))
- **[Scheduler]** Administrators can view built-in maintenance schedules and change run history limits in the default application. ([#12330](https://github.com/nocobase/nocobase/pull/12330))
- **[Approvals]**
  - The approval center has its own sidebar with counts, each list filters by approval and searches by title in one row, Started by me adds a Drafts tab, and an opened approval keeps its list selected. ([#12338](https://github.com/nocobase/nocobase/pull/12338))
  - Deployments with Approvals enabled use about 12 MB less disk space. ([#12373](https://github.com/nocobase/nocobase/pull/12373))
  - On an approval's page, Terminate now appears only after opening the More menu, on desktops and phones, so approval managers no longer hit it by accident. ([#12378](https://github.com/nocobase/nocobase/pull/12378))
- **[Organization]** Mark `@nocobase/app-plugin-organization` as deprecated and guide new applications to use `@nocobase/app-plugin-department`. ([#12359](https://github.com/nocobase/nocobase/pull/12359))
- **[Departments]** Job titles use the Job Title name throughout the department API, pages and extension points, such as `/api/departments/job-titles` and `jobTitleId`; the page moves to `…/department/job-titles`. ([#12368](https://github.com/nocobase/nocobase/pull/12368))

### 🐛 Bug Fixes

- **[API keys]** When creating a personal or system API key, errors now appear right under the field they concern and the first one is focused, instead of at the bottom of the page. ([#12298](https://github.com/nocobase/nocobase/pull/12298))
- **[CLI]**
  - Registering a deprecated plugin for the first time now requires --allow-deprecated, while existing registrations continue to work. ([#12327](https://github.com/nocobase/nocobase/pull/12327))
  - Fixed deployment installs that failed when dependency overrides referenced local workspace packages or directories. ([#12348](https://github.com/nocobase/nocobase/pull/12348))
- **[Configuration]** Shorten the Appearance settings page name from Interface and appearance to Appearance across English and remaining locales. ([#12345](https://github.com/nocobase/nocobase/pull/12345))

## [nocobase-v3-beta/2026-12-19.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-19.1)

### 🎉 New Features

- **[Agents]** Add MCP access, an MCP server through which external AI clients such as Claude Code and Cursor can use the application's business API with an API key, under the caller's permissions, with settings to enable it, limit it to reads and choose the exposed modules. ([#12186](https://github.com/nocobase/nocobase/pull/12186))
- **[Authentication]** Change registration, password, password reset, session and sign-in rate limit settings directly on System settings › Authentication without a restart; password reset, email verification and invitations send through the mailer added on System settings › Notifications right away, and email verification no longer needs code. ([#12234](https://github.com/nocobase/nocobase/pull/12234))
- **[Notifications]** Add, edit and delete notification channels and change notification runtime settings directly on System settings › Notifications, which now looks and works like Mailboxes; channel changes, retries, rate limits and the browser push key apply without a restart; a new email channel creates an application mailer that password reset and invitations can use too. ([#12235](https://github.com/nocobase/nocobase/pull/12235))
- **[Configuration]** The brand watermark on Interface and appearance can now be replaced with an uploaded image, a path or a link, or left empty to show no watermark, and sits with the logos and the browser tab icon. ([#12255](https://github.com/nocobase/nocobase/pull/12255))
- **[Users]** The user picker now offers conditions that fit the current context and flags saved conditions that need unavailable data. ([#12285](https://github.com/nocobase/nocobase/pull/12285))

### 🚀 Improvements

- **[Client]** On phones, use Back to close dialogs one at a time and drag navigation and filter drawers to dismiss them. ([#12209](https://github.com/nocobase/nocobase/pull/12209))
- **[Backup]** Create and extract large backups faster on systems with native tar and parallel gzip (`pigz`); restoring needs temporary space for one extra copy of the backup. ([#12215](https://github.com/nocobase/nocobase/pull/12215))
- **[Permissions]**
  - Permission check's low-level debug view shows operations an unrestricted role or a whole-table grant reaches as every record and field instead of "conditional", and a system key's own permission set is no longer listed as a role of the key's holder. ([#12219](https://github.com/nocobase/nocobase/pull/12219))
  - The permission editor keeps the reason an operation stayed off in view while scrolling, shows groups as section labels, marks partly selected boxes with a dash and locked boxes in grey, and words the System administrator and API key notes more clearly. ([#12237](https://github.com/nocobase/nocobase/pull/12237))
  - Mark "Shared with" and "Applies to" as required in sharing and restriction rules, with the same red asterisk as "Business object". ([#12270](https://github.com/nocobase/nocobase/pull/12270))
- **[API keys]**
  - API keys settings now organize System keys, Review member keys and Key rules into top tabs with a Personal keys button, rename Personal settings to Personal API keys, explain how to enable Same as me when off, make the whole name cell clickable, and fold Change history with permission diffs and lifecycle details. ([#12223](https://github.com/nocobase/nocobase/pull/12223))
  - Show API key expiry and Key rules durations as light gray segmented choices like the appearance settings, with ruled-out options struck through and arrow-key navigation. ([#12266](https://github.com/nocobase/nocobase/pull/12266))
- **[Mailboxes]** Give the mailbox pages the same buttons, dialogs, tabs and tables as the rest of the application, and edit the mailbox runtime settings directly on the page. ([#12225](https://github.com/nocobase/nocobase/pull/12225))
- **[Configuration]**
  - Interface and appearance now shows the default color scheme and theme with the same picture cards as Preferences, and a save shows a toast and reloads the page to apply it; a custom sidebar footer title is now a Professional and Enterprise feature. ([#12227](https://github.com/nocobase/nocobase/pull/12227))
  - Upload logos and the browser tab icon in Interface and appearance, see whether each image loads, and preview the page in light or dark with the sidebar expanded or collapsed. ([#12241](https://github.com/nocobase/nocobase/pull/12241))
- **[HTTP API]** `nocobase openapi check` reports a route whose CLI command would be listed apart from the other commands of its tag and says which `cliRoute({ command })` to add; the Knowledge index settings commands move under `kb`. ([#12230](https://github.com/nocobase/nocobase/pull/12230))
- **[Deployment]**
  - Reading metadata from large release archives takes less time and uses less memory in the application process. ([#12238](https://github.com/nocobase/nocobase/pull/12238))
  - Reading release archives no longer starts a second Node.js process: it uses pigz when installed, needs about 100 MiB less memory and validates every entry without retaining the complete file list. ([#12239](https://github.com/nocobase/nocobase/pull/12239))
  - Large release archives are scanned faster on systems without pigz. ([#12252](https://github.com/nocobase/nocobase/pull/12252))
- **[Agents]** Grant Use MCP to roles and scoped API keys under Business operations, independently of permissions to view or manage MCP settings. ([#12240](https://github.com/nocobase/nocobase/pull/12240))
- **[App templates]** System settings now opens on Users and orders its menu by accounts, AI and messages, data and files, then application and system, with MCP inside the AI submenu. ([#12254](https://github.com/nocobase/nocobase/pull/12254))
- **[Interface]**
  - Refresh on the Mailboxes, Plugins, Database and File storage settings pages and in My mailboxes is now one icon button with a tooltip at the end of its actions, spinning while it refreshes and ignoring repeated presses. ([#12256](https://github.com/nocobase/nocobase/pull/12256))
  - Clearer, shorter descriptions and hints across System settings and Personal settings, with links to Preferences, the settings address, Roles and permissions and schedule runs. ([#12267](https://github.com/nocobase/nocobase/pull/12267))
  - Filter bars in System settings (API keys member review, Schedules, Plugins) now share one look: search first, gray segmented filters and a Reset button, and the Mail accounts tab hides its status row when there is no status to choose. ([#12268](https://github.com/nocobase/nocobase/pull/12268))
- **[Notifications]**
  - Dismiss the failure banners of the Notifications and Mailboxes settings pages with their close button or by opening the failures; they stay hidden until something fails again. ([#12259](https://github.com/nocobase/nocobase/pull/12259))
  - Show Refresh on the Notifications settings page as one icon button with a "Refresh" tooltip at the end of the header actions, which spins while it refreshes and ignores repeated presses. ([#12263](https://github.com/nocobase/nocobase/pull/12263))
- **[Agent runner]**
  - Connected applications can receive host CPU usage, memory, swap, load averages and uptime in runner heartbeats. ([#12265](https://github.com/nocobase/nocobase/pull/12265))
  - Agent runners now use disk reserves received through heartbeats for cleanup and task claiming. ([#12299](https://github.com/nocobase/nocobase/pull/12299))
- **[Skills]** Application development guidance and UI examples now keep tables on phones by default, scrolling inside their frame; phone cards are an optional choice. ([#12274](https://github.com/nocobase/nocobase/pull/12274))
- **[Users]** Shorten the Chinese, Japanese, and Korean labels for the Users settings page to match the noun-only style of the other System settings items. ([#12297](https://github.com/nocobase/nocobase/pull/12297))

### 🐛 Bug Fixes

- **[Users]**
  - The invitation page marks Name and Password as required and shows its errors in the language the visitor switches to; a refused Disable, such as for the last superuser, can no longer be resubmitted from the same dialog; the Revoke sessions confirmation says the account is signed out on every browser and device. ([#12214](https://github.com/nocobase/nocobase/pull/12214))
  - Protect administrator and service accounts and limit role assignments and invitations to the sender’s permissions. ([#12262](https://github.com/nocobase/nocobase/pull/12262))
  - Fix missed invitation conflicts, incomplete large role results and conflicting preference saves across tabs. ([#12271](https://github.com/nocobase/nocobase/pull/12271))
  - Fix invitation sign-in getting stuck, language flashes, endless preference requests, stuck retries in user actions and forms, empty single roles, invitation limits, user scope picker issues and several translations. ([#12275](https://github.com/nocobase/nocobase/pull/12275))
  - Show required fields in the user form, the invitation dialog, the knowledge change proposal and the realtime example's new task form with a red asterisk, and announce them as required to screen readers. ([#12277](https://github.com/nocobase/nocobase/pull/12277))
- **[Permissions]**
  - Permission editors show a module or group as fully checked once everything it can turn on is on, a second click turns the group off, and each high-risk user operation explains its own risk. ([#12216](https://github.com/nocobase/nocobase/pull/12216))
  - Adding members to the built-in Member role offers only users and says so, and a refused member type now shows why instead of a generic error. ([#12242](https://github.com/nocobase/nocobase/pull/12242))
  - Data rules now exclude scopes that require missing table fields and sharing rules require at least one recipient on every save. ([#12243](https://github.com/nocobase/nocobase/pull/12243))
- **[Authentication]**
  - Authentication settings no longer show single sign-on or social sign-in as on when a provider lacks a required setting such as its client secret; the row shows "Incomplete" and names what is missing. ([#12220](https://github.com/nocobase/nocobase/pull/12220))
  - Harden sign-in security: disabled and deleted accounts are refused everywhere, rate limits use the real client address, every sign-in and account security change is audited, and production no longer creates the default admin123 administrator. ([#12269](https://github.com/nocobase/nocobase/pull/12269))
  - Fixed account filtering and session changes in user management and hid incomplete sign-in providers from account linking. ([#12295](https://github.com/nocobase/nocobase/pull/12295))
  - Changing your password while signing out other devices now keeps this device signed in and marked as current, brief server errors no longer sign you out, and the device list asks you to sign in again instead of offering a retry that keeps failing. ([#12296](https://github.com/nocobase/nocobase/pull/12296))
- **[Agents]** Support right-swipe dismissal, layered history back navigation, and clean full-screen return on the mobile Agent conversation panel. ([#12249](https://github.com/nocobase/nocobase/pull/12249))
- **[App templates]**
  - On phones, the app bar and page headers stay on screen when the software keyboard opens, and the Agent panel fits the visible area above it. ([#12250](https://github.com/nocobase/nocobase/pull/12250))
  - On a phone, System settings opens on a searchable list of settings pages, the back arrow on any settings page returns to that list, and both settings lists offer Back to the page you left. ([#12251](https://github.com/nocobase/nocobase/pull/12251))
- **[Configuration]** Center the text of the System settings entry and Personal settings open mode choices on the Interface and appearance page. ([#12257](https://github.com/nocobase/nocobase/pull/12257))
- **[Mailboxes]**
  - Protect mailboxes from malicious message HTML, cross-site mailbox binding, plaintext credential storage, unencrypted or internal IMAP/SMTP connections, and access to other members' drafts and private mail data. ([#12261](https://github.com/nocobase/nocobase/pull/12261))
  - Fixed interrupted mail delivery, missing attachments, and mailbox sync failures during concurrent operations. ([#12272](https://github.com/nocobase/nocobase/pull/12272))
  - Fix broken inline images in Team mailboxes, a crash when choosing the initial sync date, and forwarding or reloading messages whose body was not downloaded; Mail settings now show each Provider's configuration key, label every Gmail push address with its Provider, keep the form after a configuration conflict and validate their fields. ([#12276](https://github.com/nocobase/nocobase/pull/12276))
- **[Notifications]** Keep notification settings table rows and open row menus mounted when the page refreshes or updates loading state. ([#12280](https://github.com/nocobase/nocobase/pull/12280))
- **[Agent runner]** Single-app runners resume polling immediately after isolated early wakes, and Mac runners report available memory more accurately. ([#12293](https://github.com/nocobase/nocobase/pull/12293))

## [nocobase-v3-beta/2026-12-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.2)

### 🎉 New Features

- **[App foundation]** Plugins can add commands under another plugin's CLI topic and pages under its layout, and CLI help stays available when a target plugin is missing. ([#12212](https://github.com/nocobase/nocobase/pull/12212))

### 🚀 Improvements

- **[App host]** Restore only the files of a complete backup on an App Host, leaving its databases untouched. ([#12193](https://github.com/nocobase/nocobase/pull/12193))
- **[CLI]** Application releases pack and install faster with native tar and optional pigz, and unsafe archive entries are rejected before extraction. ([#12210](https://github.com/nocobase/nocobase/pull/12210))
- **[Organization]**
  - Collapse Organization settings pages into a default-collapsed Organization submenu in System settings. ([#12224](https://github.com/nocobase/nocobase/pull/12224))
  - Stop preinstalling and enabling the Organization plugin in new applications; install and register `@nocobase/app-plugin-organization` on demand. ([#12226](https://github.com/nocobase/nocobase/pull/12226))

### 🐛 Bug Fixes

- **[Agent runner]** ACP tasks now report exhausted quotas, and Antigravity shows usage by model group and retains token counts when interrupted. ([#12196](https://github.com/nocobase/nocobase/pull/12196))
- **[Backup]** Back up and restore one KingbaseES tenant without changing other schemas in the same database. ([#12218](https://github.com/nocobase/nocobase/pull/12218))
- **[Skills]** Prevent `pnpm install` from creating `node_modules` symlinks inside `.agents/skills/`, avoiding coding-agent startup timeouts when scanning skills. ([#12221](https://github.com/nocobase/nocobase/pull/12221))
- **[Agents]** New chats in the side panel now default to the agent last used to start a conversation on My conversations, even after a reload. ([#12222](https://github.com/nocobase/nocobase/pull/12222))

## [nocobase-v3-beta/2026-12-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.1)

### 🎉 New Features

- **[Organization]** Manage departments and members, assign roles to departments, and control which records users can access based on their department memberships. ([#12195](https://github.com/nocobase/nocobase/pull/12195))
- **[Configuration]** Server plugins can add provider types with their own validation and secret fields, and operators can inspect available types and write targets in the CLI. ([#12201](https://github.com/nocobase/nocobase/pull/12201))
- **[Agents]** Applications can link readable page records to new conversations, customize how links open, and start chats with the panel’s default agent or a specific Chat Agent ID. ([#12205](https://github.com/nocobase/nocobase/pull/12205))

### 🚀 Improvements

- **[App templates]** Flatten the settings sidebar by default with a collapsible AI submenu, replace the three-way settings menu style switcher with composable menu primitives (`item`, `submenu`, `group`, `divider`), and align settings sidebar row spacing with the main navigation. ([#12187](https://github.com/nocobase/nocobase/pull/12187))
- **[Notifications]** Use the Insert variable menu beside the notification title or body to choose a variable by name and insert it in that field. ([#12191](https://github.com/nocobase/nocobase/pull/12191))
- **[Skills]** Warn in `nocobase plugin register` and `plugin inspect` for deprecated plugins and stop guiding agents to install the deprecated approval and task center plugins. ([#12192](https://github.com/nocobase/nocobase/pull/12192))
- **[Configuration]** With the central configuration page and read APIs removed, use System settings for appearance and mailboxes, and the local CLI for configuration and node status. ([#12197](https://github.com/nocobase/nocobase/pull/12197))
- **[CLI]** Developers can require several permissions together so only eligible callers see a CLI command and agents need the same permissions to call it directly. ([#12204](https://github.com/nocobase/nocobase/pull/12204))
- **[Agents]** The chat panel reopens where you left it after a reload, its conversation list opens the full-page list, unread conversations show one dot after the title, and applications can set the chat icon and translated tool names. ([#12206](https://github.com/nocobase/nocobase/pull/12206))

### 🐛 Bug Fixes

- **[App host]** App Host 404 responses no longer list management routes, and the CLI shows the Pro registry URL when a commercial database driver is missing. ([#12198](https://github.com/nocobase/nocobase/pull/12198))
- **[Audit]** Audit logs now show permission set identifiers while masking access keys and signing keys by default. ([#12199](https://github.com/nocobase/nocobase/pull/12199))
- **[Database]** Fixed PostgreSQL migrations that failed when a relation or an explicit index shared a column with a primary key or unique constraint. ([#12200](https://github.com/nocobase/nocobase/pull/12200))
- **[Configuration]**
  - On wide screens, the save bar on the Interface and appearance page now lines up with the form instead of stretching under the live preview. ([#12202](https://github.com/nocobase/nocobase/pull/12202))
  - Provider settings now respect field locks when saved through an alias, and the CLI warns about newly sensitive values when switching provider types. ([#12208](https://github.com/nocobase/nocobase/pull/12208))
- **[Organization]** The empty Members page's button now reads "Go to Departments", matching the page it opens. ([#12203](https://github.com/nocobase/nocobase/pull/12203))

## [nocobase-v3-beta/2026-12-16.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.3)

### 🎉 New Features

- **[Mailboxes]** Add, edit and disable mail providers and change synchronization and push settings in System settings › Mailboxes without editing config.yml or restarting; the Mail pages are now called Mailboxes. ([#12177](https://github.com/nocobase/nocobase/pull/12177))
- **[Notifications]** Customize supported notification templates by channel and language, with email links included only when the template provides them. ([#12189](https://github.com/nocobase/nocobase/pull/12189))

### 🚀 Improvements

- **[Permissions]** Align Business operations in the permission editor using the same four-column grid as System settings. ([#12176](https://github.com/nocobase/nocobase/pull/12176))
- **[App templates]** Remove duplicate vertical padding in the sidebar footer for tighter spacing while preserving icon alignment. ([#12180](https://github.com/nocobase/nocobase/pull/12180))

### 🐛 Bug Fixes

- **[Backup]** App Host now rejects PostgreSQL deployments, backups and restores when the release cannot confirm schema isolation, before interrupting a running application. ([#12155](https://github.com/nocobase/nocobase/pull/12155))
- **[App templates]** Use the same browser tab icon as the NocoBase website, with the correct proportions. ([#12172](https://github.com/nocobase/nocobase/pull/12172))
- **[Mailboxes]** Report outdated or unsavable mail settings even when nothing changed, replace saved values hidden by environment variables, and refuse a mail provider whose name is already shown for another one. ([#12188](https://github.com/nocobase/nocobase/pull/12188))

## [nocobase-v3-beta/2026-12-16.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.2)

### 🚀 Improvements

- **[Agents]** Enforce action permissions on Chat Agents, add a "Follow current user (business operations only)" permission scope, show human-only actions inline with a person icon tooltip across API keys and Agents, and upgrade Agent configuration to a full two-tab page sharing the Roles & permissions editor. ([#12163](https://github.com/nocobase/nocobase/pull/12163))

### 🐛 Bug Fixes

- **[Verification]** Fix a startup failure when installing Verification on a new PostgreSQL database. ([#12168](https://github.com/nocobase/nocobase/pull/12168))

## [nocobase-v3-beta/2026-12-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.1)

### 🎉 New Features

- **[Backup]** Back up and restore local application files while leaving external databases and remote storage in place. ([#12130](https://github.com/nocobase/nocobase/pull/12130))
- **[Agents]**
  - Choose the reasoning effort and a Coding Agent's runtime in the chat composer, and switch an existing conversation to another runtime with its next message; on narrow screens these options fold into one Conversation options button. ([#12145](https://github.com/nocobase/nocobase/pull/12145))
  - Applications using the Agents plugin now offer a "Use <App> in agent" account menu entry that distributes a uniquely branded application CLI with a default Skill and permission-controlled onboarding. ([#12153](https://github.com/nocobase/nocobase/pull/12153))
- **[Configuration]** Change the application's name, logos, theme, layout and default language in System settings, with a permission you can grant to a role. ([#12166](https://github.com/nocobase/nocobase/pull/12166))

### 🚀 Improvements

- **[App host]** Deploy large application releases faster with lower peak memory usage. ([#12143](https://github.com/nocobase/nocobase/pull/12143))
- **[App templates]** Keep the sidebar footer consistent across application and settings pages with a compact layout showing the CE/Pro/EE edition badge and version. ([#12157](https://github.com/nocobase/nocobase/pull/12157))
- **[Configuration]** Roles and permissions no longer list Application configuration; every signed-in user who knows the address can open the read-only page. ([#12165](https://github.com/nocobase/nocobase/pull/12165))

### 🐛 Bug Fixes

- **[Agents]** Context chips in the Agent panel now use the full available width before their labels are truncated, and long context under a sent message is no longer cut off at the start. ([#12115](https://github.com/nocobase/nocobase/pull/12115))
- **[Permissions]** Creating many users in a single transaction now uses less memory when assigning default permissions. ([#12137](https://github.com/nocobase/nocobase/pull/12137))
- **[CLI]** Local Default deployments now include the latest workspace server changes and locally linked plugins. ([#12146](https://github.com/nocobase/nocobase/pull/12146))
- **[Agent runner]** Codex runs now retry a stalled startup once before sending the prompt and report the unresponsive step if startup fails. ([#12152](https://github.com/nocobase/nocobase/pull/12152))
- **[Authentication]** Fix "How to enable" on the Authentication settings page not opening the single sign-on, social sign-in, two-factor and passkey guides. ([#12164](https://github.com/nocobase/nocobase/pull/12164))

## [nocobase-v3-beta/2026-12-15.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.2)

### 🎉 New Features

- **[Backup]** Hosted PostgreSQL tenants can back up and restore their own schema while other tenants in the same database stay online. ([#12140](https://github.com/nocobase/nocobase/pull/12140))

### 🚀 Improvements

- **[Client]** Signed-in users enter the application right away even when the WebSocket connection is slow or blocked, and a non-blocking notice with a retry action replaces the full-screen "Unable to connect" page. ([#12132](https://github.com/nocobase/nocobase/pull/12132))
- **[Configuration]** Runtime configuration changes are stored in the database by default, and the Application configuration page is now a read-only view that no menu lists. ([#12134](https://github.com/nocobase/nocobase/pull/12134))
- **[Agents]** The chat side panel shows the agent picker in the message box toolbar, as the full-page conversation does, and new and existing conversations offer the same plain list of agents without search or headings. The Chat Agent / Coding Agent switch is gone: conversation lists show every conversation, and a new conversation offers every agent. ([#12136](https://github.com/nocobase/nocobase/pull/12136))

### 🐛 Bug Fixes

- **[Agents]** A Chat Agent turn that reaches its step limit now shows as paused with a Continue button, and commands that write to /dev/null no longer fail in the agent's virtual shell. ([#12116](https://github.com/nocobase/nocobase/pull/12116))
- **[CLI]**
  - The CLI filters commands by additional permission choices and shows which fields failed validation. ([#12117](https://github.com/nocobase/nocobase/pull/12117))
  - Fixed false errors about missing built-in types when plugins check scripts with TypeScript 6 in production builds. ([#12118](https://github.com/nocobase/nocobase/pull/12118))
- **[Users]** A username that breaks the username rules is now explained under the Username field when creating or editing a user or accepting an invitation, instead of failing with a server error, and a save whose result is unknown offers a Retry. ([#12131](https://github.com/nocobase/nocobase/pull/12131))
- **[Permissions]** The role editor shows high-risk permission descriptions in the confirmation dialog and beside selected actions. ([#12135](https://github.com/nocobase/nocobase/pull/12135))

## [nocobase-v3-beta/2026-12-15.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.1)

### 🚀 Improvements

- **[Configuration]** Application configuration now has a collapsible section sidebar that folds to icons, keeps your search and filters when you pick a section, lists unsaved changes before saving and asks before you leave with unsaved changes. ([#12122](https://github.com/nocobase/nocobase/pull/12122))

### 🐛 Bug Fixes

- **[Notifications]** Notification kinds whose variables contain a dot, such as `{{document.title}}`, can save their default text again. ([#12099](https://github.com/nocobase/nocobase/pull/12099))
- **[CLI]** `nocobase dev` stops on initial backend startup failure or a port conflict without forwarding requests to another application and recovers from broken edits at the same URL. ([#12121](https://github.com/nocobase/nocobase/pull/12121))

## [nocobase-v3-beta/2026-12-14.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-14.1)

### 🎉 New Features

- **[Authentication]**
  - Sign in with an LDAP or Microsoft Active Directory account, with users created on first sign-in and directory groups mapped to permission sets. ([#11914](https://github.com/nocobase/nocobase/pull/11914))
  - Plugins that add a sign-in method can create, link and lock users and accounts in their own database transaction through a supported authentication API, with the authentication hooks applied. ([#12052](https://github.com/nocobase/nocobase/pull/12052))
  - The Authentication settings page lists sign-in methods such as LDAP under their configured names in what the sign-in page shows, and marks a method that is enabled but not shown on the application’s sign-in page. ([#12054](https://github.com/nocobase/nocobase/pull/12054))
  - LDAP sign-in can present a client certificate to directories that demand one, such as Google Workspace Secure LDAP. ([#12057](https://github.com/nocobase/nocobase/pull/12057))
- **[Users]**
  - User management can now invite people and manage open invitations, reset passwords and delete users, shows username and creation date with sorting, refresh and phone cards, and explains refused actions with their actual reason. ([#12009](https://github.com/nocobase/nocobase/pull/12009))
  - Server plugins can subscribe to account disable, enable, and delete events after the changes commit. ([#12015](https://github.com/nocobase/nocobase/pull/12015))
- **[Agents]**
  - The usage page now counts Chat Agent conversations with Coding Agent runs, keeps history after a model service or conversation is deleted, and lets you price every model with cache prices, currency and notes without overwriting someone else's change. ([#12012](https://github.com/nocobase/nocobase/pull/12012))
  - Business pages can open the agent panel in their own scope with their own guidance and example prompts, and opening it again reuses the empty or ongoing conversation instead of adding untitled ones to the history. ([#12090](https://github.com/nocobase/nocobase/pull/12090))
- **[App templates]**
  - Configure where the System settings entry appears (sidebar, header or nowhere), brand the application with its own logo, icon and sidebar footer in `config.yml`, and find settings faster with a search box and folding categories in the settings menu. ([#12013](https://github.com/nocobase/nocobase/pull/12013))
  - Choose how settings menus group their categories (collapsible, grouped or submenu) and how the sidebar sits on the page (sidebar, floating or inset); the settings search now stays in view. ([#12043](https://github.com/nocobase/nocobase/pull/12043))
- **[Configuration]**
  - Plugins can now register custom runtime configuration store backends selected by `config.store.type`, replacing the built-in `file` configuration store. ([#12019](https://github.com/nocobase/nocobase/pull/12019))
  - Add System settings › Application configuration to view every runtime setting and its source, change settings online after a dry-run review, reset them to defaults, restart instances and check each instance's sync state. ([#12071](https://github.com/nocobase/nocobase/pull/12071))
  - Administrators can add, replace and reset named mailers, notification channels and mail providers through the configuration API or CLI, with credentials encrypted in the runtime store. ([#12082](https://github.com/nocobase/nocobase/pull/12082))
  - Administrators can discover named configuration groups and manage filesystem, S3 and Alibaba Cloud OSS disks through the configuration API. ([#12091](https://github.com/nocobase/nocobase/pull/12091))
  - Application configuration is organized by configuration section with cross-section search, and administrators can add, edit, replace and delete mail providers, system mail senders, notification channels and storage disks on the page. ([#12092](https://github.com/nocobase/nocobase/pull/12092))
  - Application configuration gets dedicated panels for interface and appearance (with a live preview), mailboxes (with the OAuth redirect URL), file storage (set a default disk and test a disk) and notification channels, and the mail, file storage and notification settings pages link straight to them. ([#12101](https://github.com/nocobase/nocobase/pull/12101))
- **[CLI]** Configuration commands choose the write target automatically, report shadowing, and accept validated JSON batches. ([#12031](https://github.com/nocobase/nocobase/pull/12031))
- **[Notifications]** Browser push is enabled by default in new applications and now works under a sub-path such as /main, shortens long messages instead of failing, limits each person to 20 devices and cleans up the browser when signing out. ([#12051](https://github.com/nocobase/nocobase/pull/12051))
- **[App host]** Host controllers can detect sustained memory pressure from inactive versions and recover applications without evicting healthy ones. ([#12072](https://github.com/nocobase/nocobase/pull/12072))
- **[Permissions]**
  - Pages can open with any of several permissions, and API keys and agents can no longer use page grants. ([#12077](https://github.com/nocobase/nocobase/pull/12077))
  - The role editor now separates a role's permission draft from its members, lists pages, business operations and system settings from what plugins declare, and lets you undo the changes it makes for you. ([#12085](https://github.com/nocobase/nocobase/pull/12085))
  - Run `nocobase authorization check` to find inconsistent page and action permissions before starting your application. ([#12110](https://github.com/nocobase/nocobase/pull/12110))

### 🚀 Improvements

- **[Agents]**
  - The agent side panel and My conversations no longer show the same conversation twice, Open in side panel keeps the panel open, the panel can be resized, My conversations spans the full width with search, filters and row actions, and Personal settings › Agent adds a runtime preference with clearer usage and runtimes. ([#12008](https://github.com/nocobase/nocobase/pull/12008))
  - Agent settings now separate business, portal and system actions, and personal views stay limited to the signed-in user. ([#12086](https://github.com/nocobase/nocobase/pull/12086))
- **[App templates]**
  - Preferences in personal settings offer a searchable language list, color mode and theme pictures, and the color mode and theme now follow your account to other browsers and tabs. ([#12010](https://github.com/nocobase/nocobase/pull/12010))
  - Homepage capability cards now open each capability's own page, showing only the capabilities the viewer can use. ([#12017](https://github.com/nocobase/nocobase/pull/12017))
- **[Notifications]**
  - The inbox is now a two-column workspace spanning the whole content area, with Pending, Unread and All tabs and one type filter, and its header popover offers a retry when messages fail to load and reports a failed "Mark all as read". ([#12014](https://github.com/nocobase/nocobase/pull/12014))
  - Personal notification settings now show how you are reached, save each switch on its own, hide unused channel columns, fit on phones, and explain clearly when this browser cannot receive push. ([#12026](https://github.com/nocobase/nocobase/pull/12026))
  - System settings › Notifications shows channels read only with their problems and a config.yml guide, gives notification kinds one column per message family with live text previews, and pages the delivery log by number. ([#12028](https://github.com/nocobase/nocobase/pull/12028))
- **[Authentication]** Authentication settings let you add more sign-in providers, hide providers a plugin uses internally, and lead their guides through Authentication; Account and security confirms unlinking and signing out of other devices and shows loading and errors instead of wrong states; the whole plugin is translated into every language. ([#12016](https://github.com/nocobase/nocobase/pull/12016))
- **[Mail]**
  - Mail's lists use the same Select as the rest of the application, and the Mail page's filters fit on one line. ([#12018](https://github.com/nocobase/nocobase/pull/12018))
  - Mailbox connections now shows Providers and runtime settings read only with what needs attention and how to change them, filters accounts by every status with paging, keeps log time windows fixed, and asks before retrying or cancelling a member's work. ([#12089](https://github.com/nocobase/nocobase/pull/12089))
  - Personal settings › Mail accounts is shown only to people who may use Mail, asks before unsaved signatures, templates or labels are lost, and makes connecting, searching and editing accounts, signatures, templates and links easier on desktop and phone. ([#12097](https://github.com/nocobase/nocobase/pull/12097))
  - The Mail workspace adds batch and hover actions, a filter popover, sidebar counts and page-based navigation; Team mail adds read, folder and starred filters, confirmations, a card list on narrow screens, and a detail drawer with attachment downloads and previous/next navigation. Images in signatures and templates are now sent as inline attachments that Gmail and other mail apps display. ([#12098](https://github.com/nocobase/nocobase/pull/12098))
- **[Configuration]**
  - Find the right configuration target and revision in one command, browse settings by section, and get repair guidance when a change fails. ([#12030](https://github.com/nocobase/nocobase/pull/12030))
  - Administrators can now edit client layout, logo variants and sidebar footer settings live from the Application configuration page, with localized labels and server-driven dropdown choices for color scheme and theme presets. ([#12084](https://github.com/nocobase/nocobase/pull/12084))
- **[Verification]** New applications no longer preinstall the Verification plugin; install it on demand when an application needs verification codes or step-up confirmation. ([#12033](https://github.com/nocobase/nocobase/pull/12033))
- **[Database explorer]** The Database settings page now shows table comments, field descriptions, defaults and attributes, indexes, constraints and a view's SQL, adds an on-demand physical structure view and a Refresh button, keeps its field table readable beside the sidebar or Agent panel, and explains database errors precisely instead of reporting the database as unreachable. ([#12034](https://github.com/nocobase/nocobase/pull/12034))
- **[Server]**
  - Standalone server proxies can connect to an address a plugin has checked while keeping HTTPS certificate verification against the original host name. ([#12038](https://github.com/nocobase/nocobase/pull/12038))
  - Administrators can set optional runtime settings without editing deployment files and identify missing plugin configuration with the CLI. ([#12075](https://github.com/nocobase/nocobase/pull/12075))
- **[Client]**
  - Overlays can add history entries at the current address so that Back closes them, without asking to discard unsaved changes on the page. ([#12039](https://github.com/nocobase/nocobase/pull/12039))
  - Plugin authors can register application configuration forms with automatic cleanup when the client shuts down. ([#12114](https://github.com/nocobase/nocobase/pull/12114))
- **[Skills]** Lint now flags hand-written record lists, status badges and forms in applications, local plugins and portals. ([#12042](https://github.com/nocobase/nocobase/pull/12042))
- **[API keys]**
  - You can explicitly grant personal and system API keys read-only access to the user directory while keeping account changes restricted to signed-in people. ([#12053](https://github.com/nocobase/nocobase/pull/12053))
  - API key permission editors match the role editor: page access and people-only actions are left out and listed in a folded note, and system keys get the Read only and Clear quick settings. ([#12088](https://github.com/nocobase/nocobase/pull/12088))
- **[Files]** Let settings pages check a file storage disk with the same rules the storage drivers use before saving it. ([#12058](https://github.com/nocobase/nocobase/pull/12058))
- **[Users]** Administrators can control access to the Users page separately from the accounts each role can view or manage and explicitly grant API keys read-only directory access. ([#12078](https://github.com/nocobase/nocobase/pull/12078))
- **[Permissions]**
  - Administrators can select individual records in data rules, see when defaults override narrower role scopes, and manage rules only through a signed-in session. ([#12081](https://github.com/nocobase/nocobase/pull/12081))
  - Administrators can grant access to settings pages separately from API operations and limit Knowledge changes by agents to proposals. ([#12083](https://github.com/nocobase/nocobase/pull/12083))
  - The role and API key permission editors are simpler: no counts, one collapsible group style, View beside the other operations, and System settings with an Enter page switch and aligned actions that adapt to narrow screens. ([#12096](https://github.com/nocobase/nocobase/pull/12096))
  - New role opens a dialog like the other role actions, and a role's members are a tab beside its permissions, shown as a simple table, or cards on phones, with each member's email. ([#12103](https://github.com/nocobase/nocobase/pull/12103))
  - Permission check now shows what a member or API key may do in the role editor's own tabs, explains where scoped records come from, flags pages that open empty or operations no page opens, and adds a Configuration health tab for grants and pages that no longer hold together. ([#12105](https://github.com/nocobase/nocobase/pull/12105))

### 🐛 Bug Fixes

- **[App foundation]** The Plugins settings page gives each command its own copy button so copying an update or repair command never disables the plugin, and it explains why a plugin cannot be disabled yet. ([#12007](https://github.com/nocobase/nocobase/pull/12007))
- **[Authentication]**
  - The Authentication settings page now lists sign-in options that other plugins add to the sign-in page, such as platform single sign-on, under "What the sign-in page shows". ([#12023](https://github.com/nocobase/nocobase/pull/12023))
  - LDAP sign-in compares group DNs exactly, refuses configuration reloads it cannot apply and provider ids other sign-in methods use, and its connection test reports ambiguous group mappings and directories that refuse simple binds. ([#12055](https://github.com/nocobase/nocobase/pull/12055))
- **[App templates]**
  - The System settings menu opens every category by default and keeps the categories you fold or open while you move between settings pages. ([#12025](https://github.com/nocobase/nocobase/pull/12025))
  - In the submenu settings menu style, long category names stay on one line with an ellipsis instead of wrapping into the next entry. ([#12045](https://github.com/nocobase/nocobase/pull/12045))
  - New applications no longer show an empty Workflow management page in System settings, settings modules show their description under the title, and custom empty list messages no longer leave an extra gap. ([#12063](https://github.com/nocobase/nocobase/pull/12063))
- **[Agents]**
  - The online Agent keeps the skills selected by the current page and explains when a turn reaches its step limit. ([#12029](https://github.com/nocobase/nocobase/pull/12029))
  - Fix the AI settings pages: actions follow your permissions, the team default Agent can be set again, model service and runtime settings keep your input, skill drafts are no longer lost, and the services, runtimes and skills lists can be searched, filtered and paged. ([#12035](https://github.com/nocobase/nocobase/pull/12035))
- **[Notifications]**
  - The inbox badge no longer reloads its unread count when you switch tabs or windows, and it updates instantly when a message arrives. ([#12046](https://github.com/nocobase/nocobase/pull/12046))
  - Notification channels no longer expose webhook tokens or SMS and email credentials under custom channel names, email no longer drops messages when more than four are sent at once and reuses SMTP connections, and Feishu, DingTalk and SMS delivery handle Markdown, rate limits and provider errors more reliably. ([#12049](https://github.com/nocobase/nocobase/pull/12049))
  - The delivery log masks recipients' email addresses and phone numbers and no longer stores or shows providers' error text, sensitive notification actions are rate limited per user, and deliveries are no longer sent twice or left waiting when a worker loses its lease or every channel is disabled. ([#12050](https://github.com/nocobase/nocobase/pull/12050))
- **[Files]**
  - File storage no longer serves files outside an upload's own location, downloads every stored file instead of rendering it, applies each disk's file size limit to uploads, and new applications start without an empty S3 disk warning even when the default disk is misconfigured. ([#12048](https://github.com/nocobase/nocobase/pull/12048))
  - The File storage settings page fits its tables to the screen, keeps loaded data when a refresh fails, checks one disk or all disks from the list, shows OSS domains, complete copyable configuration examples and files a failed check left behind, and reads correctly in every interface language. ([#12061](https://github.com/nocobase/nocobase/pull/12061))
- **[Audit]** Audit logs now redact configuration changes, record roles on portal routes, keep business fields such as status or country codes while hiding more credentials, and report write failures and dropped events. ([#12056](https://github.com/nocobase/nocobase/pull/12056))
- **[CLI]** Developers can run plugin removal from outside an application in a source workspace and typecheck the file storage page without loading server types. ([#12070](https://github.com/nocobase/nocobase/pull/12070))
- **[Agent runner]** The Runner now reports exhausted usage allowances as quota failures even when the provider returns HTTP 429. ([#12076](https://github.com/nocobase/nocobase/pull/12076))
- **[Configuration]**
  - Administrators can now edit automatic sign-in and model token limits with the correct controls and see which changes need a restart. ([#12079](https://github.com/nocobase/nocobase/pull/12079))
  - Mail senders from config.yml can switch type online even when an environment variable sets one of their fields, and the configuration page marks mailer errors on the field, shows the default sender as a select and guides you when a referenced group is empty. ([#12100](https://github.com/nocobase/nocobase/pull/12100))
- **[Mail]** You can now connect your own mailbox in personal settings without access to the Mail page, and administrators can grant sending and team processing separately. ([#12080](https://github.com/nocobase/nocobase/pull/12080))

## [nocobase-v3-beta/2026-12-11.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-11.1)

### 🎉 New Features

- **[Agents]**
  - Chat Agents using an Ollama Cloud model service can now search the web with the configured service key. ([#11960](https://github.com/nocobase/nocobase/pull/11960))
  - Enable Command Code on a Runner to use it in coding agents and ACP personal sessions. ([#11989](https://github.com/nocobase/nocobase/pull/11989))
  - Enable TRAE CLI on a Runner or use it for personal ACP sessions. ([#11990](https://github.com/nocobase/nocobase/pull/11990))
- **[Configuration]**
  - Export application configuration rules in a value-free build manifest and warn when a field does not belong to the selected driver. ([#11969](https://github.com/nocobase/nocobase/pull/11969))
  - Add a runtime configuration store, off by default, that a deployment can turn on to save supported settings while the app runs. ([#11975](https://github.com/nocobase/nocobase/pull/11975))
  - View and change a running application's configuration through `/api/config` or `config set --target store`, see where each value comes from and when a change takes effect, and check every instance's configuration state with `config status`; enable the runtime configuration store with `config.store.type: database` (off by default). ([#11981](https://github.com/nocobase/nocobase/pull/11981))
- **[CLI]** Check and export your application's OpenAPI documentation from the command line without starting a server. ([#11971](https://github.com/nocobase/nocobase/pull/11971))
- **[App host]**
  - The App Host checks a configuration change with the running App before applying it, keeps the previous file to fall back on, reports what waits for a restart, and lets an App on a single Host restart itself. ([#11980](https://github.com/nocobase/nocobase/pull/11980))
  - App Host operators can keep idle applications running at capacity and check whether another application fits. ([#11996](https://github.com/nocobase/nocobase/pull/11996))

### 🚀 Improvements

- **[Skills]**
  - The app development Skill now starts frontend work from a short UI baseline and a UI reference example with one page per standard page pattern, judges pages by one frontend rules file, and the Default template's lint checks pages for hard-coded colors, other icon libraries, Badge statuses and native validation. ([#11943](https://github.com/nocobase/nocobase/pull/11943))
  - Generated apps have a checked pattern for read-only business access, and the built-in agent explains when an endpoint is closed to it. ([#11967](https://github.com/nocobase/nocobase/pull/11967))
- **[CLI]** OpenAPI commands show clearer business action fixes and quieter logs, and export help explains how to match the running application's session cookie name. ([#11977](https://github.com/nocobase/nocobase/pull/11977))
- **[Configuration]** An application now starts when a saved secret setting cannot be decrypted with its current keys: that setting falls back to its default, the log and `config check` name it, and plugins can move saved settings when they rename or remove a field. ([#11984](https://github.com/nocobase/nocobase/pull/11984))
- **[App templates]** Start the default NocoBase 3 application template from version `3.0.0-beta.1` to distinguish it from NocoBase 2. ([#11992](https://github.com/nocobase/nocobase/pull/11992))

### 🐛 Bug Fixes

- **[Knowledge base]** Show indexing status on Knowledge space and document pages in Demo Mode. ([#11959](https://github.com/nocobase/nocobase/pull/11959))
- **[Agents]**
  - Existing conversations continue with the first available allowed model when their selected model is unavailable, or return a clear error if none is available. ([#11961](https://github.com/nocobase/nocobase/pull/11961))
  - Refresh an existing conversation’s allowed models through the configuration API and select a newly enabled model while keeping the saved prompt and tools. ([#11962](https://github.com/nocobase/nocobase/pull/11962))
- **[CLI]** The configuration CLI hides more connection secrets, accepts writes under empty YAML sections, and reports successful reads as `success` in JSON. ([#11968](https://github.com/nocobase/nocobase/pull/11968))
- **[Agent runner]** Preserve the operation categories and file locations reported by ACP agents for conversation tool steps. ([#11988](https://github.com/nocobase/nocobase/pull/11988))
- **[Server]** Fixed child application deployment failing when no configuration node ID is supplied. ([#11999](https://github.com/nocobase/nocobase/pull/11999))

## [nocobase-v3-beta/2026-12-09.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-09.1)

### 🎉 New Features

- **[Background jobs]**
  - Run CPU-intensive queue consumers in Worker threads and verify their application service requirements at compile time. ([#11881](https://github.com/nocobase/nocobase/pull/11881))
  - Background jobs and recurring jobs can run CPU-heavy work in worker threads and call application services from there, so requests stay responsive. ([#11882](https://github.com/nocobase/nocobase/pull/11882))
- **[Plugin development]**
  - An application can take over a page or an API route it does not own: `nocobase plugin eject` copies a plugin's source into `client/overrides` or `server/overrides`, where the application's copy takes the place of the plugin's, and a route override can also be written by hand. User management is the first plugin to support ejecting. ([#11940](https://github.com/nocobase/nocobase/pull/11940))
  - Use `nocobase plugin eject` to customize the pages and API endpoints supplied by 11 more built-in plugins. ([#11949](https://github.com/nocobase/nocobase/pull/11949))
  - Customize authentication and access settings pages and API endpoints by ejecting them into your application. ([#11951](https://github.com/nocobase/nocobase/pull/11951))
- **[Agents]** Customize Agents pages and API endpoints by ejecting them into your application. ([#11950](https://github.com/nocobase/nocobase/pull/11950))
- **[CLI]** Applications can mount CLI distribution manifests, platform resolution, and archive downloads as separate routes. ([#11963](https://github.com/nocobase/nocobase/pull/11963))
- **[Configuration]** Inspect effective configuration and its sources, and preview or apply YAML edits while preserving comments and checking for concurrent changes. ([#11965](https://github.com/nocobase/nocobase/pull/11965))
- **[Users]** Applications can eject the Users plugin's invitation page with `nocobase plugin eject users invite` and change it in their own copy. ([#11966](https://github.com/nocobase/nocobase/pull/11966))

### 🚀 Improvements

- **[Plugin development]** Applications can eject and customize Knowledge and Mail pages and API operations. ([#11948](https://github.com/nocobase/nocobase/pull/11948))
- **[Skills]** The UI component check reports nothing on a new application created from the Default template, so its findings only point at your own code. ([#11954](https://github.com/nocobase/nocobase/pull/11954))
- **[Agents]** Pages can open the Agent chat on a new conversation with only their context, without the introduction text. ([#11956](https://github.com/nocobase/nocobase/pull/11956))
- **[App templates]** Status badges are now compact and drawn without an outline, closer to shadcn's badge. ([#11958](https://github.com/nocobase/nocobase/pull/11958))

### 🐛 Bug Fixes

- **[Background jobs]** Check composed Worker RPC host methods against the required interface at compile time. ([#11942](https://github.com/nocobase/nocobase/pull/11942))

## [nocobase-v3-beta/2026-12-08.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-08.1)

### 🎉 New Features

- **[Agents]**
  - The Agent panel shows a reply's reasoning and tool calls as one collapsible summary line per group, with readable command output, file diffs, approval cards and a clear card when a run fails. ([#11856](https://github.com/nocobase/nocobase/pull/11856))
  - Add Chat Agents for model service chat models, picked by name in the chat panel; add Chat and Coding Agents by checking models in one drawer, or a chat model by its ID; add Chat Agents for newly checked chat models when saving a model service; and see why an agent is unavailable now, and where to fix it, in a tooltip on the Agents list. ([#11879](https://github.com/nocobase/nocobase/pull/11879))
- **[Server]** Server plugins can register their own WebSocket endpoints alongside the built-in realtime endpoint. ([#11861](https://github.com/nocobase/nocobase/pull/11861))
- **[CLI]** Serve CLI downloads at a configurable path and use `nocobase cli build --package` to package an installed Node.js command. ([#11862](https://github.com/nocobase/nocobase/pull/11862))
- **[Notifications]**
  - Notification senders can choose delivery channels per event, and administrators can see which channels the sender controls. ([#11931](https://github.com/nocobase/nocobase/pull/11931))
  - Administrators can edit and preview supported notification titles and messages in each language, or restore their defaults. ([#11932](https://github.com/nocobase/nocobase/pull/11932))
- **[Background jobs]** Run tasks in dedicated Node.js worker threads with cancellation and request-response messaging. ([#11934](https://github.com/nocobase/nocobase/pull/11934))

### 🚀 Improvements

- **[Agents]**
  - Agent conversations show actionable model failures, retain optional denial reasons, and let users read all saved tool output. ([#11877](https://github.com/nocobase/nocobase/pull/11877))
  - A failed, cancelled or unconfirmed agent reply is now shown once, as one status card in the reply's place with Resend or Refresh history on the latest turn. ([#11925](https://github.com/nocobase/nocobase/pull/11925))
  - Chat Agent conversations and the default agent setting show the Chat Agent's real name instead of "Online agent", including after it is renamed, disabled or deleted. ([#11930](https://github.com/nocobase/nocobase/pull/11930))
- **[Users]** Drag user-scope conditions into order and select multiple roles directly on pages that enable this option. ([#11880](https://github.com/nocobase/nocobase/pull/11880))
- **[App templates]** The Examples application template is retired: `create-app` no longer offers `--template examples`, and Default is the open-source template. ([#11935](https://github.com/nocobase/nocobase/pull/11935))
- **[Background jobs]** Run tasks in Worker threads with typed host callbacks, progress reporting, and cancellation. ([#11939](https://github.com/nocobase/nocobase/pull/11939))

### 🐛 Bug Fixes

- **[Agents]** The agent conversation's scrollbar in the side panel and the conversations workspace now runs along the right edge, with space between the messages and the scrollbar. ([#11917](https://github.com/nocobase/nocobase/pull/11917))
- **[CLI]** Fixed a Windows startup timeout that could prevent `pnpm dev` from serving the application. ([#11926](https://github.com/nocobase/nocobase/pull/11926))
- **[Agent runner]**
  - Long tool titles no longer interrupt run updates, and if the server rejects an event batch the runner stops the agent and reports why. ([#11929](https://github.com/nocobase/nocobase/pull/11929))
  - Coding agents can retry temporary model service failures without losing access to the model on the runner. ([#11938](https://github.com/nocobase/nocobase/pull/11938))

## [nocobase-v3-beta/2026-12-04.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-04.1)

### 🎉 New Features

- **[Table settings]** Add a Table settings plugin that lets each person choose a list's columns, widths, sort, default filter and page size, export what they see, and lets administrators set everyone's default. ([#11852](https://github.com/nocobase/nocobase/pull/11852))

### 🚀 Improvements

- **[Development tooling]** Report tests that fake only part of the clock, such as `vi.spyOn(Date, 'now')`, and point to `vi.useFakeTimers({ toFake: ['Date'] })` instead. ([#11849](https://github.com/nocobase/nocobase/pull/11849))
- **[Agents]** The Agent panel now opens at once the first time: it loads in the background after sign-in, and a placeholder shows immediately while it is still loading. ([#11859](https://github.com/nocobase/nocobase/pull/11859))

### 🐛 Bug Fixes

- **[Interface]** Restore UI Library publication by updating agent components to a published, compatible agents plugin version. ([#11857](https://github.com/nocobase/nocobase/pull/11857))

## [nocobase-v3-beta/2026-12-03.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-03.1)

### 🎉 New Features

- **[Server]** Plugins can compile front-end code they store as data, such as approval node pages, on the server against the application's build, sharing its React, theme and UI components. ([#11772](https://github.com/nocobase/nocobase/pull/11772))
- **[Users]** Add a user picker that combines specific users, one or several roles and ways other plugins add (such as departments or the leaders above a person), previews whom it names, and resolves it to the enabled people in order. ([#11817](https://github.com/nocobase/nocobase/pull/11817))
- **[App host]** App Host can recover valid deployments in a set and report individual deployments that fail preflight. ([#11820](https://github.com/nocobase/nocobase/pull/11820))
- **[Agents]** Agents can use the business actions that plugins offer to every agent, within what the person who woke them may do, and Roles & permissions lists plugin businesses so administrators can grant them. ([#11835](https://github.com/nocobase/nocobase/pull/11835))

### 🚀 Improvements

- **[Agent runner]** Runners compress run and job reports to reduce upload size and help large batches pass through proxies with request size limits. ([#11834](https://github.com/nocobase/nocobase/pull/11834))
- **[App templates]** On wide screens, pages in the application layout, including plugin pages and child pages, stay within a centered maximum width (1440px by default, set in the theme); boards and diagrams can declare full width on their route. ([#11836](https://github.com/nocobase/nocobase/pull/11836))
- **[Interface]** Projects, Releases, and Agent Sessions are maintained in Studio, and project and issue blocks are removed from the Core UI Library. ([#11843](https://github.com/nocobase/nocobase/pull/11843))
- **[Testing tools]** List the slowest test files after each test run of an application or plugin, and add those taking 30 seconds or more to the GitHub Actions job summary. ([#11845](https://github.com/nocobase/nocobase/pull/11845))

### 🐛 Bug Fixes

- **[Notifications]** When a channel outage prevents all required notification deliveries, retrying `notify()` with the same idempotency key after recovery now delivers the notification once. ([#11807](https://github.com/nocobase/nocobase/pull/11807))
- **[Users]** On phones, the Users settings page shows each user as a card with their status and actions, and keeps search, filters and sort on one row. ([#11814](https://github.com/nocobase/nocobase/pull/11814))
- **[App templates]**
  - The lifecycle example's Expense reports page now shows the first reports on a phone's first screen without scrolling. ([#11815](https://github.com/nocobase/nocobase/pull/11815))
  - Show the start of the ticket queue on the first screen of the lifecycle example's help desk page on phones. ([#11816](https://github.com/nocobase/nocobase/pull/11816))
- **[Projects]**
  - On phones the project list shows one card per project with a Sort menu, "New project" stays beside the title, the pagination text stays on one line, and the search box says it searches project names. ([#11819](https://github.com/nocobase/nocobase/pull/11819))
  - The project list stays a table on phones instead of switching to cards. ([#11821](https://github.com/nocobase/nocobase/pull/11821))
  - The new issue form marks the title as required, returns focus to it when it is missing, and keeps what was entered, including pasted images, across a page reload. ([#11824](https://github.com/nocobase/nocobase/pull/11824))
- **[Interface]** On phones, list pages show their New action as a plus icon beside the page title, and screen readers name each chip's remove button. ([#11825](https://github.com/nocobase/nocobase/pull/11825))
- **[Agent runner]**
  - Reduce accidental Runner shutdowns during development server cleanup on shared machines. ([#11830](https://github.com/nocobase/nocobase/pull/11830))
  - Runner logs show the HTTP status, reported server, and a short, redacted summary when a gateway rejects a report. ([#11831](https://github.com/nocobase/nocobase/pull/11831))
- **[Files]** Cluster readiness checks report local file usage faster across database engines. ([#11839](https://github.com/nocobase/nocobase/pull/11839))

## [nocobase-v3-beta/2026-12-01.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.2)

### 🐛 Bug Fixes

- **[Mail]** Show mail Providers as cards on phones in Mailbox connections settings, so every field is visible without scrolling sideways. ([#11812](https://github.com/nocobase/nocobase/pull/11812))
- **[App templates]** The lifecycle example's "About this example" guide is folded by default on phones so the page's list shows on the first screen. ([#11813](https://github.com/nocobase/nocobase/pull/11813))

## [nocobase-v3-beta/2026-12-01.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.1)

### 🚀 Improvements

- **[Notifications]** Web Push notifications can show the application's own small icon in the Android status bar instead of the browser's. ([#11785](https://github.com/nocobase/nocobase/pull/11785))
- **[Agents]**
  - Reduce the database work needed when runners report run events. ([#11802](https://github.com/nocobase/nocobase/pull/11802))
  - Conversation usage loads faster on large deployments. ([#11804](https://github.com/nocobase/nocobase/pull/11804))

### 🐛 Bug Fixes

- **[CLI]** Development servers use patched Vite and listen only on this machine by default, with explicit opt-in for LAN access. ([#11788](https://github.com/nocobase/nocobase/pull/11788))
- **[App host]** Managed applications can be deployed at a nested base path. ([#11791](https://github.com/nocobase/nocobase/pull/11791))
- **[Agents]**
  - Resumed Claude conversations no longer double-count prior spend, and conversation usage uses configured prices and includes cache-write tokens. ([#11795](https://github.com/nocobase/nocobase/pull/11795))
  - Resumed runner conversations preserve the cached system prompt while receiving current workspace details. ([#11798](https://github.com/nocobase/nocobase/pull/11798))
  - Reduce database contention and delays when many Runner requests arrive at once. ([#11801](https://github.com/nocobase/nocobase/pull/11801))
  - Load and acknowledge agent conversations with fewer database reads and pause conversation polling in hidden tabs. ([#11803](https://github.com/nocobase/nocobase/pull/11803))
- **[Database]** Speed up indexed enum lookups, agent session lookups and scheduler reconciliation. ([#11799](https://github.com/nocobase/nocobase/pull/11799))

## [nocobase-v3-beta/2026-11-29.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-29.1)

### 🎉 New Features

- **[CLI]** Capture routes at multiple widths, languages, and color modes from an isolated development application with `nocobase screenshot`. ([#11767](https://github.com/nocobase/nocobase/pull/11767))
- **[Client]** The Default application template includes a Calendar component for date selection. ([#11771](https://github.com/nocobase/nocobase/pull/11771))

### 🚀 Improvements

- **[App templates]** Open System settings from the bottom of the sidebar or the mobile navigation drawer in the Default and Examples templates. ([#11758](https://github.com/nocobase/nocobase/pull/11758))
- **[Agents]**
  - View usage for a single task over its whole life, with tasks you can no longer access shown only in anonymous totals. ([#11764](https://github.com/nocobase/nocobase/pull/11764))
  - Usage reports load faster when you open the page or change the date range. ([#11769](https://github.com/nocobase/nocobase/pull/11769))
- **[Notifications]** Push notifications can update the installed app's icon badge while the app is closed. ([#11765](https://github.com/nocobase/nocobase/pull/11765))
- **[CLI]** Build and type-check NocoBase applications faster with native TypeScript and reusable type-check results. ([#11766](https://github.com/nocobase/nocobase/pull/11766))
- **[Development tooling]**
  - New plugins use type-aware Oxlint, and application plugin tooling works with TypeScript 6 and 7. ([#11770](https://github.com/nocobase/nocobase/pull/11770))
  - New applications and plugins use native TypeScript 7 for faster builds and type checks. ([#11775](https://github.com/nocobase/nocobase/pull/11775))

### 🐛 Bug Fixes

- **[Notifications]** Fix browser push subscription, support a dedicated outbound proxy, and explain device test failures; clicking a notification reliably opens its target. ([#11763](https://github.com/nocobase/nocobase/pull/11763))

## [nocobase-v3-beta/2026-11-27.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.3)

### 🎉 New Features

- **[Message broker]** Message broker adapters can set a default attempt limit per subscription, with explicit limits taking precedence. ([#11760](https://github.com/nocobase/nocobase/pull/11760))

## [nocobase-v3-beta/2026-11-27.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.2)

### 🎉 New Features

- **[Server]** Rotate audit files by UTC date and size, and keep archives for at least the configured retention period after the last write. ([#11742](https://github.com/nocobase/nocobase/pull/11742))
- **[App host]** Managed App Hosts can remove an App and its business data while keeping its backups until they expire. ([#11743](https://github.com/nocobase/nocobase/pull/11743))
- **[Audit]** Configure audit snapshots and redaction in the application YAML, with request and response bodies off by default. ([#11745](https://github.com/nocobase/nocobase/pull/11745))

### 🚀 Improvements

- **[App templates]** Default applications now preinstall Knowledge and Verification for optional activation. ([#11747](https://github.com/nocobase/nocobase/pull/11747))
- **[General]** Published packages no longer include CHANGELOG.md, which makes them smaller. ([#11754](https://github.com/nocobase/nocobase/pull/11754))

### 🐛 Bug Fixes

- **[Agents]** OpenCode can finish starting on offline runtimes, and runtime details show why model detection failed. ([#11751](https://github.com/nocobase/nocobase/pull/11751))

## [nocobase-v3-beta/2026-11-27.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.1)

### 🎉 New Features

- **[Agents]** Skills return their `SKILL.md` metadata, and an application can keep chosen skills from being edited, deleted or attached. ([#11675](https://github.com/nocobase/nocobase/pull/11675))
- **[Server]** Record important API operations and send audit events to configurable destinations, including a log file. ([#11694](https://github.com/nocobase/nocobase/pull/11694))
- **[Message broker]** Plugins can publish and consume messages within and across applications through configurable middleware; messages published in a database transaction are sent only after it commits, and consumers can skip repeated messages in the same transaction as their database writes. ([#11695](https://github.com/nocobase/nocobase/pull/11695))
- **[Client]** Let signed-in pages hide the application header and sidebar while keeping their access checks. ([#11720](https://github.com/nocobase/nocobase/pull/11720))
- **[Notifications]** Send SMS through Alibaba Cloud or Tencent Cloud and verify phone numbers and sensitive actions with one-time codes. ([#11722](https://github.com/nocobase/nocobase/pull/11722))
- **[Verification]** Integrate verification codes, phone binding, and step-up verification with typed requests and React hooks. ([#11738](https://github.com/nocobase/nocobase/pull/11738))
- **[Skills]** Guide Community applications through an upgrade to Professional or Enterprise, and applications from retired scenario templates through a migration to Enterprise. ([#11739](https://github.com/nocobase/nocobase/pull/11739))

### 🚀 Improvements

- **[Client]** System settings stays beside the avatar, the settings and inbox icons show tooltips, and the authentication page is now labeled Authentication. ([#11715](https://github.com/nocobase/nocobase/pull/11715))
- **[Agents]** Agent availability loads faster on installations with a large run history. ([#11717](https://github.com/nocobase/nocobase/pull/11717))
- **[Mail]** Mail pages now use the same title size as the other settings pages. ([#11721](https://github.com/nocobase/nocobase/pull/11721))
- **[Database]** Reduce schema queries in repeated PostgreSQL and SQLite transactions. ([#11741](https://github.com/nocobase/nocobase/pull/11741))

### 🐛 Bug Fixes

- **[Agents]**
  - See token usage and costs for online conversations by agent, including usage reported before a turn stopped or failed. ([#11719](https://github.com/nocobase/nocobase/pull/11719))
  - Runner claims release the agent lock sooner and keep work queued if the runner disconnects before dispatch commits. ([#11735](https://github.com/nocobase/nocobase/pull/11735))
- **[Permissions]** Editing or deleting a default access rule that no longer exists now returns a clear error without timing out. ([#11724](https://github.com/nocobase/nocobase/pull/11724))
- **[Agent runner]**
  - The runner now recognizes a DeepSeek API key saved in the dsh Web settings instead of reporting that dsh needs login. ([#11726](https://github.com/nocobase/nocobase/pull/11726))
  - Fixed missing models when a runner detects OpenCode 2.4 immediately after startup. ([#11728](https://github.com/nocobase/nocobase/pull/11728))
- **[Database]** Load newly added and previously skipped sample data when enabled on any deployment. ([#11744](https://github.com/nocobase/nocobase/pull/11744))

## [nocobase-v3-beta/2026-11-25.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-25.1)

### 🚀 Improvements

- **[Create app]** The multi-app, sub-app and multi-portal creation aliases can now enable their respective capabilities in Enterprise applications. ([#11702](https://github.com/nocobase/nocobase/pull/11702))
- **[Interface]** Default lifecycle diagrams to compact process mode and support folding shared early-termination final states into node hover notes and execution outcome badges. ([#11707](https://github.com/nocobase/nocobase/pull/11707))

### 🐛 Bug Fixes

- **[App foundation]** Deployed applications now list development dependency plugins under Not enabled in Settings. ([#11704](https://github.com/nocobase/nocobase/pull/11704))

## [nocobase-v3-beta/2026-11-24.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.2)

### 🎉 New Features

- **[App host]** A managed App Host can back up and restore its Apps, both in-process and on Docker, using each App's own backup commands, and the application images (amd64 and arm64) now include the PostgreSQL, MySQL and MariaDB client tools they need. ([#11668](https://github.com/nocobase/nocobase/pull/11668))

### 🚀 Improvements

- **[API keys]** Applications can turn off member key and rule administration while keeping personal and system key management available. ([#11696](https://github.com/nocobase/nocobase/pull/11696))

### 🐛 Bug Fixes

- **[Mail]** Saving a mail template under a name you already use now reports that the name is taken instead of a server error. ([#11682](https://github.com/nocobase/nocobase/pull/11682))
- **[Permissions]** Assigning a permission set that a user already holds now reports a conflict instead of a server error. ([#11683](https://github.com/nocobase/nocobase/pull/11683))
- **[Server]** Apps loaded in-process by the Host now record their migrations under the app's package name, like standalone, Docker and CLI runs, so version checks and backup restore work across entries. ([#11692](https://github.com/nocobase/nocobase/pull/11692))
- **[Agent runner]** Stop rejecting task checkouts with benign linked-worktree metadata inside submodules, validate active submodule `core.worktree` settings with concise Git errors, and self-heal drifted permissions on owned run temporary directories with detailed diagnostics. ([#11701](https://github.com/nocobase/nocobase/pull/11701))

## [nocobase-v3-beta/2026-11-24.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.1)

### 🎉 New Features

- **[Backup]** Create, inspect, verify, and restore application database and upload backups through the built-in backup commands. ([#11642](https://github.com/nocobase/nocobase/pull/11642))
- **[Client]**
  - Applications can remove plugin pages by ID and automatically hide their linked toolbar shortcuts. ([#11670](https://github.com/nocobase/nocobase/pull/11670))
  - Applications can disable the built-in settings, chat, inbox and mail pages individually. ([#11679](https://github.com/nocobase/nocobase/pull/11679))
- **[Authentication]** Server-side authentication extensions can use the active transaction to commit or roll back their database changes with authentication. ([#11681](https://github.com/nocobase/nocobase/pull/11681))
- **[Files]** Applications can disable the file storage administration endpoints while keeping attachment services. ([#11685](https://github.com/nocobase/nocobase/pull/11685))
- **[Agents]** Applications can disable hosted model services while retaining Runner models and usage reports. ([#11686](https://github.com/nocobase/nocobase/pull/11686))
- **[API keys]** Applications can disable system API key management endpoints while existing keys continue to work. ([#11687](https://github.com/nocobase/nocobase/pull/11687))

### 🚀 Improvements

- **[Cluster and distributed]** Default and Examples no longer bundle the distributed plugin, and existing applications can migrate to the Pro cluster readiness plugin. ([#11678](https://github.com/nocobase/nocobase/pull/11678))

### 🐛 Bug Fixes

- **[Agents]** Demo datasets now work with model services disabled, and agent and inbox controls have translations in all supported languages. ([#11690](https://github.com/nocobase/nocobase/pull/11690))

## [nocobase-v3-beta/2026-11-23.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-23.1)

### 🎉 New Features

- **[Interface]** The UI Library permission editor sets a role in three tabs: menus only control what shows in the sidebar, each business object's actions and data scope are set once with other actions following or narrowing View, and system settings pages are set on their own without data scopes. ([#11603](https://github.com/nocobase/nocobase/pull/11603))
- **[Mail]**
  - Choose which folders each mail account synchronizes; messages of folders you remove are deleted locally after a confirmation, while mail on the server is untouched. ([#11605](https://github.com/nocobase/nocobase/pull/11605))
  - Download an individual mail message as an original .eml file, including its attachments. ([#11623](https://github.com/nocobase/nocobase/pull/11623))
- **[Plugin lifecycle]** Lifecycle definitions can update related records in the same transaction when an instance resumes. ([#11659](https://github.com/nocobase/nocobase/pull/11659))
- **[App templates]** Administrators can open Workflow management from System settings in new Default applications before the first workflow is added. ([#11660](https://github.com/nocobase/nocobase/pull/11660))
- **[Client]** Members can manage their account security and personal API keys in Personal settings, and administrators can manage users, roles, storage and schedules in System settings. ([#11663](https://github.com/nocobase/nocobase/pull/11663))
- **[Agents]** Runtimes can now use the Antigravity CLI as an Agent tool, and the tool list shows it after Pi. ([#11664](https://github.com/nocobase/nocobase/pull/11664))

### 🚀 Improvements

- **[Agents]**
  - A new agent whose model another provider already has is named with the provider in half-width parentheses, such as "OpenCode · Qwen3.8 Flash (example-provider)". ([#11632](https://github.com/nocobase/nocobase/pull/11632))
  - Skill pages no longer say online agents only read scripts, and the file tree marks the scripts folder with one icon instead of a badge on every file. ([#11635](https://github.com/nocobase/nocobase/pull/11635))
- **[Skills]** The application development Skill now guides agents through adding controls to suspend, resume, reset, or restart lifecycle instances with record-level permissions and audit history. ([#11641](https://github.com/nocobase/nocobase/pull/11641))
- **[Agent runner]** Codex, OpenCode and Pi suggest GPT-6.2 Sol and Astra and include their standard usage rates by default. ([#11645](https://github.com/nocobase/nocobase/pull/11645))
- **[Plugin lifecycle]** Extensions can check whether a lifecycle instance has left a state since a recorded entry. ([#11661](https://github.com/nocobase/nocobase/pull/11661))
- **[App templates]** Empty workflow lists now use consistent spacing, and the Definitions tab explains how to manage workflows with an Agent in the project repository. ([#11667](https://github.com/nocobase/nocobase/pull/11667))

## [nocobase-v3-beta/2026-11-20.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-20.1)

### 🎉 New Features

- **[Agents]** Choose how hard an online agent thinks (default, off, or minimal to extra high) beside the model in the chat, for any online model, with a notice in the conversation when the model does not support the level. ([#11555](https://github.com/nocobase/nocobase/pull/11555))
- **[Agent runner]** Runners can check out, push and build SSH repositories with deployment keys and verified host fingerprints. ([#11614](https://github.com/nocobase/nocobase/pull/11614))
- **[Plugin lifecycle]** Administrators can suspend, resume, reset, or restart a lifecycle instance and review the changes in the ticket example. ([#11628](https://github.com/nocobase/nocobase/pull/11628))

### 🚀 Improvements

- **[Agents]** Show OpenCode and Pi models with their provider, and show what the coding tool said when a run fails. ([#11622](https://github.com/nocobase/nocobase/pull/11622))

### 🐛 Bug Fixes

- **[CLI]** Fixed CLI and runner installation behind gateways that redirect requests to the same origin ([#11616](https://github.com/nocobase/nocobase/pull/11616))
- **[Agent runner]** Read-only runs can fetch over managed SSH, and the runner rejects pushes through that connection. ([#11627](https://github.com/nocobase/nocobase/pull/11627))

## [nocobase-v3-beta/2026-11-19.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-19.1)

### 🎉 New Features

- **[CLI]** Preinstall plugins with their Skills, enable them for deployment, and use separate commands to unregister or uninstall them. ([#11612](https://github.com/nocobase/nocobase/pull/11612))

### 🚀 Improvements

- **[CLI]** `logs export` no longer has an `--issue` filter; exports cover the selected dates for every chosen runner. ([#11594](https://github.com/nocobase/nocobase/pull/11594))
- **[Database]** Warn by default when applied migration sources are missing and report every missing or irreversible target before rolling back the latest batch. ([#11595](https://github.com/nocobase/nocobase/pull/11595))
- **[Knowledge base]**
  - Links in knowledge documents now open in a new tab, except links to a heading on the same page, and wide tables scroll sideways instead of squeezing columns. ([#11598](https://github.com/nocobase/nocobase/pull/11598))
  - Knowledge base file entries gather Replace, Download and History in their header, preview Markdown like articles, show the extracted text with line numbers and highlighted citations, and open previews in full screen. ([#11601](https://github.com/nocobase/nocobase/pull/11601))
- **[Projects]** Projects uses manual task and subtask forms and retires operation plans and intake tools, including their CLI commands. ([#11604](https://github.com/nocobase/nocobase/pull/11604))
- **[App templates]** Applications created from the same Default or Examples release now install the same direct NocoBase package versions. ([#11613](https://github.com/nocobase/nocobase/pull/11613))

### 🐛 Bug Fixes

- **[Agent runner]** Retry private package registry authorization failures with the run's credentials and support application creation and template downloads. ([#11584](https://github.com/nocobase/nocobase/pull/11584))
- **[Database]** Empty date and time values read back as empty on every database, instead of failing as the invalid value "Z" on KingbaseES in Oracle-compatible mode. ([#11597](https://github.com/nocobase/nocobase/pull/11597))
- **[CLI]** Keep development runtime configuration out of deployment archives and preserve the previous archive when packing fails. ([#11600](https://github.com/nocobase/nocobase/pull/11600))
- **[Server]** Show the correct application name and version in embedded application pages and API documentation. ([#11608](https://github.com/nocobase/nocobase/pull/11608))
- **[Agents]** Remove retired quota windows from runtime usage when Codex reports its current set of windows ([#11609](https://github.com/nocobase/nocobase/pull/11609))

## [nocobase-v3-beta/2026-11-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.2)

### 🎉 New Features

- **[Agents]**
  - Export sanitized runtime logs and merge local timelines, with live collection progress and server-configured export date ranges. ([#11563](https://github.com/nocobase/nocobase/pull/11563))
  - Choose the runtime for the next message in an idle Runner conversation while keeping its history. ([#11577](https://github.com/nocobase/nocobase/pull/11577))

### 🚀 Improvements

- **[Interface]** View workflow versions through a menu styled consistently with category tags, and reuse the version selector from the UI Library. ([#11569](https://github.com/nocobase/nocobase/pull/11569))
- **[App host]** Allow operators to configure preview archive checksum and extraction timeouts. ([#11578](https://github.com/nocobase/nocobase/pull/11578))
- **[Skills]** The upgrade Skill now upgrades to the `latest` release by default, so applications created from a beta keep receiving updates after the stable release. ([#11589](https://github.com/nocobase/nocobase/pull/11589))

## [nocobase-v3-beta/2026-11-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.1)

### 🚀 Improvements

- **[App host]** Managed Hosts can allocate internal ports automatically and recover their current connection after a restart, while fixed-port conflicts fail explicitly. ([#11576](https://github.com/nocobase/nocobase/pull/11576))

### 🐛 Bug Fixes

- **[Agents]** Avoid redundant conversation list reloads when opening a conversation on a slow connection. ([#11571](https://github.com/nocobase/nocobase/pull/11571))
- **[Authentication]** Return visitors to their original page with its query and fragment after signing in. ([#11573](https://github.com/nocobase/nocobase/pull/11573))

## [nocobase-v3-beta/2026-11-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-16.1)

### 🎉 New Features

- **[Plugin lifecycle]** Lifecycle processes support independent versions, freeze record parameters at creation and supplement legacy live parameters once with visible upgrade provenance. ([#11507](https://github.com/nocobase/nocobase/pull/11507))
- **[CLI]** Support child application creation and deployment command extensions, with request-based routing to independent App Hosts. ([#11557](https://github.com/nocobase/nocobase/pull/11557))
- **[Files]** Configure separate upload storage directories for file repositories sharing the same storage bucket. ([#11565](https://github.com/nocobase/nocobase/pull/11565))

### 🚀 Improvements

- **[Permissions]** Let applications authorize agent configuration, protected deployments and knowledge editing through the initiating user's permissions. ([#11554](https://github.com/nocobase/nocobase/pull/11554))

### 🐛 Bug Fixes

- **[API keys]** Create and rotate API keys with names up to 100 characters by default and return name validation failures as client errors. ([#11558](https://github.com/nocobase/nocobase/pull/11558))
- **[Server]** Keep child application pages and WebSocket connections accessible when the server uses an environment proxy. ([#11564](https://github.com/nocobase/nocobase/pull/11564))
- **[Mail]** Explain mailbox connection failures by protocol and cause, with credential-safe diagnostic logs. ([#11566](https://github.com/nocobase/nocobase/pull/11566))

## [nocobase-v3-beta/2026-11-13.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.2)

### 🎉 New Features

- **[CLI]** Safely reuse declared CLI operation keys, stream large uploads, and provide an independent public installer while preserving existing update and protected installation behavior. ([#11535](https://github.com/nocobase/nocobase/pull/11535))
- **[Agents]** Enable Native OnlineAgent web search for configured DeepSeek models using existing service credentials. ([#11551](https://github.com/nocobase/nocobase/pull/11551))

### 🚀 Improvements

- **[Release management]** Keep app lists responsive as environments grow and match search text literally. ([#11553](https://github.com/nocobase/nocobase/pull/11553))

### 🐛 Bug Fixes

- **[Release management]** Time out stalled release downloads and allow cancellation so queued deployments can continue. ([#11547](https://github.com/nocobase/nocobase/pull/11547))

## [nocobase-v3-beta/2026-11-13.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.1)

### 🎉 New Features

- **[Agents]** Applications can distribute their CLI independently of Agents while existing Agents installations keep their download and update protocols. ([#11539](https://github.com/nocobase/nocobase/pull/11539))

### 🚀 Improvements

- **[Agents]** The runtime list shows each coding tool's concurrency limit and current runs beside the tool. ([#11530](https://github.com/nocobase/nocobase/pull/11530))
- **[App templates]** Run a new application's test files in parallel, so `pnpm test` finishes several times faster. ([#11543](https://github.com/nocobase/nocobase/pull/11543))

### 🐛 Bug Fixes

- **[Authentication]** Improve sign-in security and preserve password recovery after updating authentication dependencies. ([#11526](https://github.com/nocobase/nocobase/pull/11526))
- **[Mail]**
  - Import new IMAP messages promptly during mailbox verification and between synchronization runs, and resume large mailbox synchronization safely. ([#11529](https://github.com/nocobase/nocobase/pull/11529))
  - The mail plugin now requires imapflow 2.2.9 or later, which its IMAP synchronization needs. ([#11550](https://github.com/nocobase/nocobase/pull/11550))
- **[Agents]** Show files uploaded by conversation runners in their replies and retain them with the conversation. ([#11532](https://github.com/nocobase/nocobase/pull/11532))
- **[Release management]** Retrying a deployment the app host refused for memory reuses the already expanded release, and each app shows a single clear state with readable capacity messages. ([#11544](https://github.com/nocobase/nocobase/pull/11544))

## [nocobase-v3-beta/2026-11-12.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-12.1)

### 🎉 New Features

- **[Server]** Plugins can provide application-local ID generation without replacing the application's ID provider, while keeping synchronous generation and previously resolved service references. ([#11489](https://github.com/nocobase/nocobase/pull/11489))
- **[Create app]** Create multi-app projects with a root Main application, independently deployed children, and synchronized development, migration and deployment Skills. ([#11497](https://github.com/nocobase/nocobase/pull/11497))

### 🚀 Improvements

- **[Users]** Invitation emails are now written in one language chosen when inviting, with a localized subject and expiry time, and the sign-up page opens in that language. ([#11482](https://github.com/nocobase/nocobase/pull/11482))
- **[Skills]** Table row actions in new and template pages now sit in one consistent "⋮" menu at the end of the row, with no actions column header and no pinned column. ([#11484](https://github.com/nocobase/nocobase/pull/11484))
- **[Agents]** The runtime list shows each coding tool's quota usage and when an exhausted quota resets, and its version column shows only Latest or Upgradable. ([#11494](https://github.com/nocobase/nocobase/pull/11494))
- **[Projects]**
  - Refresh task reminders faster for people responsible for a small part of a large project backlog. ([#11502](https://github.com/nocobase/nocobase/pull/11502))
  - Reduce project task grouping work while preserving visible parent context and dependency counts. ([#11503](https://github.com/nocobase/nocobase/pull/11503))
- **[Knowledge base]** Load knowledge-space directories with fewer queries while preserving document visibility and archived counts. ([#11506](https://github.com/nocobase/nocobase/pull/11506))
- **[App templates]** Move the Main-only multi-app template and scenario Skills to Pro, delivering child applications through deployment archives. ([#11511](https://github.com/nocobase/nocobase/pull/11511))

### 🐛 Bug Fixes

- **[Demo mode]** Fix a blank application when Demo Mode is registered in an application whose System settings nest categories and modules under the same path. ([#11455](https://github.com/nocobase/nocobase/pull/11455))
- **[Mail]** Speed up IMAP synchronization and attachment downloads, and tolerate mailbox changes during verification. ([#11490](https://github.com/nocobase/nocobase/pull/11490))
- **[Agents]** Clarified runtime quota settings and empty states, kept thresholds visible to viewers, and displayed quota windows in readable units ([#11493](https://github.com/nocobase/nocobase/pull/11493))
- **[Users]** After registering with automatic sign-in turned off, the register page now shows that the request was submitted instead of an empty form. ([#11495](https://github.com/nocobase/nocobase/pull/11495))
- **[CLI]** Build applications without compiling unrelated example applications, with a larger default compiler heap. ([#11508](https://github.com/nocobase/nocobase/pull/11508))
- **[Create app]** Add scoped NocoBase registry selection while preserving the legacy --registry option with migration guidance. ([#11512](https://github.com/nocobase/nocobase/pull/11512))

## [nocobase-v3-beta/2026-11-11.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-11.1)

### 🎉 New Features

- **[Agents]** Show Claude quota windows and let runtime owners pause new work at a chosen usage threshold ([#11483](https://github.com/nocobase/nocobase/pull/11483)) by @2013xile

### 🚀 Improvements

- **[Skills]** Applications built with the development Skill now get phone-ready pages on first delivery, and the templates' data table can show records as cards on phones. ([#11402](https://github.com/nocobase/nocobase/pull/11402)) by @chenos
- **[Files]** Configure attachment upload limits per storage disk, with consistent size hints and validation for tasks, comments and Agent conversations. ([#11460](https://github.com/nocobase/nocobase/pull/11460)) by @2013xile
- **[Knowledge base]** Applications can turn off knowledge semantic indexing, which removes its settings, routes and permission; the Knowledge indexing permission is now translated and grouped. ([#11471](https://github.com/nocobase/nocobase/pull/11471)) by @2013xile
- **[Interface]** The UI Library's issue table shows statuses as shapes, an agent owner's avatar and the project, and can add columns, group rows and a compact phone layout. ([#11478](https://github.com/nocobase/nocobase/pull/11478)) by @2013xile

### 🐛 Bug Fixes

- **[Agents]**
  - Hide agent runs and transcripts when their subjects are not visible to the reader. ([#11470](https://github.com/nocobase/nocobase/pull/11470)) by @2013xile
  - A message sent while an agent is still answering joins its queue instead of being refused as busy, and a run that fails while being prepared shows why without reloading. ([#11481](https://github.com/nocobase/nocobase/pull/11481)) by @2013xile
- **[Agent runner]** Read native Claude user settings during model discovery and user, project and local settings during conversations so configured providers and model aliases work in the runner. ([#11480](https://github.com/nocobase/nocobase/pull/11480)) by @2013xile
- **[Demo mode]** Keep a demo visitor's language choice in their own browser instead of saving it to the shared demo account. ([#11486](https://github.com/nocobase/nocobase/pull/11486)) by @gchust

## [nocobase-v3-beta/2026-11-10.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-10.2)

### 🐛 Bug Fixes

- **[Create app]** Creating an app from a private NocoBase registry preserves the configured default registry for third-party dependencies. ([#11473](https://github.com/nocobase/nocobase/pull/11473)) by @chenos

## [nocobase-v3-beta/2026-11-10.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-10.1)

### 🎉 New Features

- **[Agents]** People can choose whether their runs go to their personal runners or to shared runners first; the other kind still takes a run about a second later when the preferred kind cannot. ([#11408](https://github.com/nocobase/nocobase/pull/11408)) by @2013xile
- **[Agent runner]** Runners install `@nocobase/*` packages from the default registry and use NocoBase's private registry, with the token the application keeps, only when a project declares it or a package is missing elsewhere. ([#11415](https://github.com/nocobase/nocobase/pull/11415)) by @2013xile
- **[App templates]** After a create, edit or delete, related lists, details, cards and counts in template applications show the new data the next time they are visible. ([#11417](https://github.com/nocobase/nocobase/pull/11417)) by @katherinehhh
- **[Server]**
  - Support coordinated database tasks across multiple named connections, scoped module CLI registration and reliable cleanup of stopped deployments. ([#11418](https://github.com/nocobase/nocobase/pull/11418)) by @chenos
  - Support required database preparation hooks and report preparation failures, with fresh runs resetting every selected database before any migration or Seed begins. ([#11456](https://github.com/nocobase/nocobase/pull/11456)) by @cgyrock

### 🚀 Improvements

- **[Notifications]** Notification templates open in a drawer with a shareable address, are grouped by category with a compact filter bar, show translated names instead of technical identifiers, and preview in the interface language. ([#11462](https://github.com/nocobase/nocobase/pull/11462)) by @katherinehhh
- **[CLI]** Support scoped portal packages in App CLI registration and package management. ([#11464](https://github.com/nocobase/nocobase/pull/11464)) by @chenos
- **[Create app]** Create multi-portal applications with a template alias and guidance for authenticated commercial registry access. ([#11466](https://github.com/nocobase/nocobase/pull/11466)) by @chenos

### 🐛 Bug Fixes

- **[Interface]**
  - Keep the agent chat panel's input above the soft keyboard on phones. ([#11409](https://github.com/nocobase/nocobase/pull/11409)) by @zhouyanliang
  - The notification logs block installs with `shadcn add` again, gives the source column the space, formats dates in the application language, follows the theme's status colors, can hide its own heading when used as a tab, and adds Korean and Russian. ([#11459](https://github.com/nocobase/nocobase/pull/11459)) by @katherinehhh
- **[Agents]** Let agents confirm whether their current run starts an independent tool session before reviewing a change. ([#11416](https://github.com/nocobase/nocobase/pull/11416)) by @2013xile
- **[App templates]** Keep the application's tab icon visible when the browser or system uses a dark theme. ([#11463](https://github.com/nocobase/nocobase/pull/11463)) by @katherinehhh

## [nocobase-v3-beta/2026-11-09.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.3)

### 🎉 New Features

- **[Skills]** Add Agent Skills for configuring and verifying multi-instance applications and shared Redis backends. ([#11397](https://github.com/nocobase/nocobase/pull/11397)) by @chenos
- **[App foundation]** Add a `foundation.scanOnStart` setting that stops App Foundation from scanning at application start, and turn it off for test applications so tests start and close faster. ([#11403](https://github.com/nocobase/nocobase/pull/11403)) by @Molunerfinn

### 🚀 Improvements

- **[App templates]** Improve Database explorer browsing and mobile page spacing, and move Features and extensions into System settings with configurable access permissions. ([#11386](https://github.com/nocobase/nocobase/pull/11386)) by @chenos

## [nocobase-v3-beta/2026-11-09.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.2)

### 🚀 Improvements

- **[App foundation]** Features and extensions now opens the first matching feature by default on desktop while preserving search filters. ([#11396](https://github.com/nocobase/nocobase/pull/11396)) by @chenos

### 🐛 Bug Fixes

- **[App templates]** Keep generated application catalog checks compatible with additional plugins that use generic introductions. ([#11399](https://github.com/nocobase/nocobase/pull/11399)) by @chenos

## [nocobase-v3-beta/2026-11-09.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-09.1)

### 🎉 New Features

- **[Agents]** Preserve quota-limited work on its original Runner and resume the original session when quota recovers. ([#11372](https://github.com/nocobase/nocobase/pull/11372)) by @2013xile
- **[Languages]** Add Russian and Korean to the agents, projects, releases, knowledge and other core plugins, and correct mistranslated terms such as "issue" and "executor" in their other languages. ([#11379](https://github.com/nocobase/nocobase/pull/11379)) by @2013xile
- **[App foundation]** Discover application features and extensions in System settings, inspect their configuration, and use Agent setup guidance alongside database browsing. ([#11383](https://github.com/nocobase/nocobase/pull/11383)) by @chenos

### 🚀 Improvements

- **[Authentication]** Configure password recovery through auth.passwordReset.mailer; move existing auth.email.mailer references directly to the new field. ([#11346](https://github.com/nocobase/nocobase/pull/11346)) by @cgyrock
- **[Permissions]** Reduce redundant database reads during permission checks and automatic ticket closure. ([#11357](https://github.com/nocobase/nocobase/pull/11357)) by @chenos
- **[Agents]**
  - A run history's agent filter can list only the agents that ran on that subject, including removed ones. ([#11367](https://github.com/nocobase/nocobase/pull/11367)) by @app/nocobase-studio
  - Runtime owners and administrators can clear a quota mark before its known reset time, and a mark lifts by itself when the same quota window reports quota left again. ([#11369](https://github.com/nocobase/nocobase/pull/11369)) by @2013xile
  - Allow applications to keep fixed instructions first in independent agent sessions for better prompt cache reuse. ([#11371](https://github.com/nocobase/nocobase/pull/11371)) by @2013xile
  - Share queued agent runs between runners in proportion to each runner's limit for the run's coding tool, so idler runners take the next run first. ([#11388](https://github.com/nocobase/nocobase/pull/11388)) by @2013xile
- **[Release management]**
  - Show each shared app host once on the environments page as a capacity card linking to its running apps; the apps list shows each app's runtime state with why and filters by it, and an app's page mentions the host only when it affects that app. ([#11380](https://github.com/nocobase/nocobase/pull/11380)) by @2013xile
  - Apps are listed and created on their environment's page, with each app's runtime state and a state filter; a shared host's card links to each environment's running apps. ([#11385](https://github.com/nocobase/nocobase/pull/11385)) by @2013xile
- **[Projects]** Issue activity says "added a relation to" or "removed the relation to" for related issues, on both issues, instead of calling them dependencies. ([#11389](https://github.com/nocobase/nocobase/pull/11389)) by @2013xile
- **[Realtime updates]** Configure application realtime brokers under `realtime.broker`, preserving the in-memory default and reporting legacy configuration paths with migration guidance. ([#11392](https://github.com/nocobase/nocobase/pull/11392)) by @cgyrock
- **[Server]** Standardize Concurrency, Jobs and Queue settings under `backends` and reject legacy or mixed configuration with migration guidance instead of silently falling back to local execution. ([#11393](https://github.com/nocobase/nocobase/pull/11393)) by @cgyrock

### 🐛 Bug Fixes

- **[Database]** Improve indexed sorting of non-nullable fields while preserving null ordering and pagination. ([#11356](https://github.com/nocobase/nocobase/pull/11356)) by @chenos
- **[App host]**
  - Keep preview admission stable when transient heap usage rises while preserving bounded Host rotation. ([#11359](https://github.com/nocobase/nocobase/pull/11359)) by @2013xile
  - Keep shared application Hosts responsive with bounded archive work, live memory admission and recycling that protects active requests and deployments. ([#11373](https://github.com/nocobase/nocobase/pull/11373)) by @2013xile
- **[Agents]**
  - Preserve refused chat messages for recovery and present a consistent next step for conversation problems. ([#11361](https://github.com/nocobase/nocobase/pull/11361)) by @2013xile
  - Retry temporary repository access problems before starting an Agent and show the actual failure when preparation cannot recover. ([#11374](https://github.com/nocobase/nocobase/pull/11374)) by @2013xile
  - Start a fresh agent session when switching between read-only and writable work, while keeping existing writable sessions reusable. ([#11377](https://github.com/nocobase/nocobase/pull/11377)) by @2013xile
  - A conversation interrupted by a dropped connection recovers once it is idle and refreshed. ([#11381](https://github.com/nocobase/nocobase/pull/11381)) by @2013xile
- **[App templates]**
  - Remove the floating annotation toolbar from newly generated Examples applications. ([#11366](https://github.com/nocobase/nocobase/pull/11366)) by @gchust
  - Applications in a language other than English no longer show "Loading application…" in English while they start. ([#11376](https://github.com/nocobase/nocobase/pull/11376)) by @chenos
- **[Release management]** Let release page descriptions use the available width while keeping page actions visible. ([#11368](https://github.com/nocobase/nocobase/pull/11368)) by @gchust
- **[Skills]** The UI component checker now flags native and shadcn Input date fields, and the Examples work calendar picks holiday dates from a calendar instead of the browser's native date picker. ([#11378](https://github.com/nocobase/nocobase/pull/11378)) by @chenos
- **[Agent runner]** Automatically recover runner services after unexpected termination while keeping explicit stops stopped and reporting failed update restarts. ([#11384](https://github.com/nocobase/nocobase/pull/11384)) by @2013xile

## [nocobase-v3-beta/2026-11-06.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-06.1)

### 🎉 New Features

- **[Agents]** Share completed conversation snapshots with selected users and revoke their read-only access. ([#11326](https://github.com/nocobase/nocobase/pull/11326)) by @2013xile

### 🚀 Improvements

- **[Release management]**
  - Cancel deployments before switching, replace older queued deployments, and see queue positions while archive processing runs outside the application Host. ([#11337](https://github.com/nocobase/nocobase/pull/11337)) by @2013xile
  - Let applications include authenticated execution details in artifact operation logs for troubleshooting. ([#11360](https://github.com/nocobase/nocobase/pull/11360)) by @2013xile
- **[Client]** Keep loading feedback consistent across pages, tables, lists, pickers, uploads and background tasks, and keep submit buttons stable while preserving form submission protection. ([#11349](https://github.com/nocobase/nocobase/pull/11349)) by @katherinehhh
- **[App templates]** Remove default Refresh buttons from ordinary application pages and shared generation guidance while retaining automatic updates and contextual retries. ([#11353](https://github.com/nocobase/nocobase/pull/11353)) by @chenos
- **[App foundation]** The App foundation page shows capabilities in a wrapping grid with clear status badges, separate selection, readable extension names and key numbers grouped by capability. ([#11362](https://github.com/nocobase/nocobase/pull/11362)) by @katherinehhh

### 🐛 Bug Fixes

- **[Agent sessions]** Keep agent settings available with long option descriptions and show concrete discovery failure reasons. ([#11344](https://github.com/nocobase/nocobase/pull/11344)) by @zhouyanliang
- **[Release management]** Keep active previews connected, let hidden tabs release capacity, and bound host memory use and rotation waits. ([#11345](https://github.com/nocobase/nocobase/pull/11345)) by @2013xile
- **[General]** Keep link and native button actions aligned in dialog footers, including long labels on narrow screens. ([#11351](https://github.com/nocobase/nocobase/pull/11351)) by @chenos
- **[App templates]** Keep detail-page parent navigation visible on desktop and mobile, with safe destinations and consistent page-generation guidance. ([#11352](https://github.com/nocobase/nocobase/pull/11352)) by @chenos
- **[Agents]** Show the sharing backdrop in phone Agent panels, format snapshot cutoffs in the application language and display the conversation agent in shared replies. ([#11358](https://github.com/nocobase/nocobase/pull/11358)) by @2013xile

## [nocobase-v3-beta/2026-11-05.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-05.2)

### 🚀 Improvements

- **[Agents]** Let applications start independent agent sessions with bounded handoff summaries. ([#11341](https://github.com/nocobase/nocobase/pull/11341)) by @2013xile
- **[App foundation]** App foundation statistics now show a plain metric name before each value, with the same name on the summary cards and in capability details. ([#11342](https://github.com/nocobase/nocobase/pull/11342)) by @katherinehhh

### 🐛 Bug Fixes

- **[Release management]** Keep environment App inputs aligned when their labels wrap. ([#11338](https://github.com/nocobase/nocobase/pull/11338)) by @gchust

## [nocobase-v3-beta/2026-11-05.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-05.1)

### 🎉 New Features

- **[Agent runner]**
  - Let runs use the official Gitea CLI with their supplied credentials. ([#11313](https://github.com/nocobase/nocobase/pull/11313)) by @2013xile
  - Run DeepSeek Harness as a coding tool on execution machines through ACP. ([#11314](https://github.com/nocobase/nocobase/pull/11314)) by @2013xile
- **[Notifications]** Show registered notification scenarios and safe synthetic content previews in a unified read-only template directory. ([#11331](https://github.com/nocobase/nocobase/pull/11331)) by @katherinehhh
- **[Users]** Keep users' selected language across browsers and devices, and let background tasks resolve their preferred language by user ID. ([#11332](https://github.com/nocobase/nocobase/pull/11332)) by @mytharcher
- **[App templates]** Applications built from the templates show administration as one System settings entry that opens a home page of cards by category, with tabs inside each module. ([#11333](https://github.com/nocobase/nocobase/pull/11333)) by @katherinehhh

### 🚀 Improvements

- **[App templates]** Unify the Default and Examples sidebar and sign-in slogans as “AI + NocoBase” and “Build reliable business systems”, and remove the template name from the Default footer while keeping its version. ([#11321](https://github.com/nocobase/nocobase/pull/11321)) by @katherinehhh
- **[Agent sessions]**
  - Show usage in My Agent's session details as rows, the same way as runner conversations. ([#11329](https://github.com/nocobase/nocobase/pull/11329)) by @zhouyanliang
  - Simplify Runner Agent and My Agent session rows by removing secondary agent, runtime and project labels. ([#11330](https://github.com/nocobase/nocobase/pull/11330)) by @zhouyanliang
  - Show a linked task's full-width title in session details, with its key and status on the line below. ([#11335](https://github.com/nocobase/nocobase/pull/11335)) by @zhouyanliang
- **[Agents]** The runtime drawer's overview, workspaces and runs tables give their width to tool quotas, directories and issues instead of short columns, so sizes, types and agent names are no longer cut off. ([#11336](https://github.com/nocobase/nocobase/pull/11336)) by @zhouyanliang

### 🐛 Bug Fixes

- **[Demo mode]** Open protected demo links automatically while keeping the current account and destination URL. ([#11319](https://github.com/nocobase/nocobase/pull/11319)) by @gchust
- **[Agents]** Remove restored conversations from the archived list automatically. ([#11320](https://github.com/nocobase/nocobase/pull/11320)) by @gchust
- **[Authentication]** Give accurate registration feedback, sign in new accounts by default, and warn about configurations that cannot explain the next step. ([#11322](https://github.com/nocobase/nocobase/pull/11322)) by @katherinehhh
- **[Server]** Give a request ten minutes to arrive instead of five, so a large upload over a slow link is no longer cut off with HTTP 408. ([#11323](https://github.com/nocobase/nocobase/pull/11323)) by @gchust
- **[CLI]** Restart running background agent connections after CLI upgrades and provide recovery steps when agent settings cannot load. ([#11334](https://github.com/nocobase/nocobase/pull/11334)) by @zhouyanliang

## [nocobase-v3-beta/2026-11-04.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-04.1)

### 🎉 New Features

- **[Server]** Configure named application mailers once for password reset, invitations and email notifications while retaining existing sender configurations. ([#11284](https://github.com/nocobase/nocobase/pull/11284)) by @cgyrock
- **[Caching]** Keep custom cache drivers isolated between applications while allowing registration before first use. ([#11302](https://github.com/nocobase/nocobase/pull/11302)) by @cgyrock

### 🚀 Improvements

- **[Interface]**
  - Share conversation headers across pages and panels, with optional related-work details and list-first navigation. ([#11285](https://github.com/nocobase/nocobase/pull/11285)) by @2013xile
  - The agent sessions page and the side panel share one workspace that adapts to the space it has, so they look and work the same. ([#11312](https://github.com/nocobase/nocobase/pull/11312)) by @2013xile
- **[Database]** Applications and plugins can recognize duplicate-key errors consistently across supported databases without treating unrelated SQLite constraints as duplicates. ([#11298](https://github.com/nocobase/nocobase/pull/11298)) by @mytharcher
- **[App foundation]** Keep App Foundation results across restarts and update them in the background on refresh or kernel changes, with compact statistics and clear historical states. ([#11300](https://github.com/nocobase/nocobase/pull/11300)) by @katherinehhh
- **[Agents]** Explain why Runner conversations are waiting and allow withdrawing an unclaimed turn before choosing another Agent. ([#11303](https://github.com/nocobase/nocobase/pull/11303)) by @2013xile
- **[App templates]** Move theme settings into the account menu in both application templates while preserving saved preferences. ([#11309](https://github.com/nocobase/nocobase/pull/11309)) by @katherinehhh

### 🐛 Bug Fixes

- **[Mail]** Allow IMAP/SMTP users to move, archive and delete the selected folder copy safely, with explanations when an action is unavailable. ([#10895](https://github.com/nocobase/nocobase/pull/10895)) by @cgyrock
- **[Files]** Center images in file preview dialogs. ([#11292](https://github.com/nocobase/nocobase/pull/11292)) by @katherinehhh
- **[App foundation]** Preserve database model associations through proven local callbacks and query accessors, and reject malformed request header names. ([#11293](https://github.com/nocobase/nocobase/pull/11293)) by @katherinehhh
- **[Interface]**
  - Show the last two characters of Chinese, Japanese and Korean names in default text avatars, ignoring spaces. ([#11294](https://github.com/nocobase/nocobase/pull/11294)) by @katherinehhh
  - Conversation details open inside the conversation and close when you press outside them, on desktop and phone. ([#11304](https://github.com/nocobase/nocobase/pull/11304)) by @2013xile
- **[Agents]** Let applications admit agent runs under their executing user's permissions and let runs change only their own comments from the current run. ([#11307](https://github.com/nocobase/nocobase/pull/11307)) by @2013xile

## [nocobase-v3-beta/2026-11-02.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-02.1)

### 🚀 Improvements

- **[Agents]** Applications can order conversation-linked work by its latest update without additional requests. ([#11283](https://github.com/nocobase/nocobase/pull/11283)) by @2013xile
- **[Users]** Invited users can choose an optional username and correct conflicts without losing their form. ([#11289](https://github.com/nocobase/nocobase/pull/11289)) by @2013xile

### 🐛 Bug Fixes

- **[Agents]**
  - Explain exhausted tool quota and known reset times for queued runs instead of reporting unavailable tools. ([#11279](https://github.com/nocobase/nocobase/pull/11279)) by @zhouyanliang
  - Continue unreceived queued messages after stopping a Runner turn without creating duplicate messages. ([#11282](https://github.com/nocobase/nocobase/pull/11282)) by @zhouyanliang
- **[Projects]** Show why a saved comment did not start work, including when the comment run limit was reached. ([#11280](https://github.com/nocobase/nocobase/pull/11280)) by @2013xile
- **[Agent sessions]** Press Enter for new lines on phones and use the send button to submit personal agent messages. ([#11281](https://github.com/nocobase/nocobase/pull/11281)) by @app/nocobase-studio
- **[App foundation]** Restore evidence-backed data model associations through guarded service factories in App Foundation. ([#11287](https://github.com/nocobase/nocobase/pull/11287)) by @katherinehhh

## [nocobase-v3-beta/2026-10-31.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-31.1)

### 🎉 New Features

- **[Realtime updates]** Redis-backed realtime now requires explicit registration of the commercial broker plugin, while single-instance applications retain the built-in Memory broker. ([#11258](https://github.com/nocobase/nocobase/pull/11258)) by @cgyrock
- **[App templates]** Add a four-step employee onboarding example with private recoverable drafts, conditional validation and duplicate-safe employee creation. ([#11259](https://github.com/nocobase/nocobase/pull/11259)) by @katherinehhh

### 🚀 Improvements

- **[Projects]** Read issue details and refresh progress with fewer database queries. ([#11264](https://github.com/nocobase/nocobase/pull/11264)) by @2013xile
- **[Concurrency]** Keep local locks held until explicit release, task completion, or application shutdown without treating lease durations as task timeouts. ([#11269](https://github.com/nocobase/nocobase/pull/11269)) by @cgyrock
- **[Agents]** Keep runner conversations current with fewer duplicate reads and batch linked work in conversation lists. ([#11272](https://github.com/nocobase/nocobase/pull/11272)) by @2013xile

### 🐛 Bug Fixes

- **[Realtime updates]** Reduce repeated requests when opening tasks, inboxes and conversations while preserving live updates. ([#11257](https://github.com/nocobase/nocobase/pull/11257)) by @2013xile
- **[Agents]**
  - Show the saved Agent description when reopening its editor immediately after saving. ([#11268](https://github.com/nocobase/nocobase/pull/11268)) by @2013xile
  - Distinguish workspace preparation from Agent startup and keep received replies before queued follow-ups. ([#11271](https://github.com/nocobase/nocobase/pull/11271)) by @2013xile
- **[Agent sessions]** Show the session list before the details on narrower pages, and remember whether My Agent's details are open. ([#11275](https://github.com/nocobase/nocobase/pull/11275)) by @gchust

## [nocobase-v3-beta/2026-10-30.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-30.1)

### 🎉 New Features

- **[Concurrency]**
  - Application developers can coordinate fixed-TTL critical sections through a reusable concurrency API and in-process backend, with cancellable waits, safe timer-failure handling, deadline-safe shutdown and automatic backend cleanup. ([#11209](https://github.com/nocobase/nocobase/pull/11209)) by @cgyrock
  - Applications can configure named process-local concurrency services and share one lock manager across plugins. ([#11256](https://github.com/nocobase/nocobase/pull/11256)) by @cgyrock
- **[Background jobs]** Redis-backed background and scheduled jobs now require the commercial Jobs Redis Server plugin, while Memory jobs remain available without it. ([#11229](https://github.com/nocobase/nocobase/pull/11229)) by @cgyrock
- **[Authentication]** Configure password recovery with an independent SMTP or Resend sender while preserving existing custom callbacks and legacy email channels. ([#11233](https://github.com/nocobase/nocobase/pull/11233)) by @cgyrock
- **[Database]** Support portable case-insensitive text searches with a LOWER expression in database queries. ([#11236](https://github.com/nocobase/nocobase/pull/11236)) by @2013xile
- **[Agents]**
  - Choose and retain a supported reasoning effort for each Runner conversation. ([#11239](https://github.com/nocobase/nocobase/pull/11239)) by @2013xile
  - Allow Runner conversations to use project repositories and preserve their workspace when changing Agents. ([#11244](https://github.com/nocobase/nocobase/pull/11244)) by @2013xile

### 🚀 Improvements

- **[Agents]**
  - Remove legacy Agents vector collections in Agents 2, with migration guidance and retained data, while preserving model services and Knowledge indexing. ([#11216](https://github.com/nocobase/nocobase/pull/11216)) by @cgyrock
  - Fill Agent descriptions from a compact template menu with Undo, including automatic suggestions for newer models in known families. ([#11249](https://github.com/nocobase/nocobase/pull/11249)) by @2013xile
- **[Projects]**
  - Allow applications to translate automatic comment notices using their own message types while keeping private provenance hidden. ([#11220](https://github.com/nocobase/nocobase/pull/11220)) by @2013xile
  - Allow applications to page completed task history without loading every historical task. ([#11224](https://github.com/nocobase/nocobase/pull/11224)) by @2013xile
  - Reduce repeated database and refresh requests for task details and progress. ([#11225](https://github.com/nocobase/nocobase/pull/11225)) by @2013xile
  - Load issue cards in lightweight batches and keep unrelated task details from reloading during live updates. ([#11240](https://github.com/nocobase/nocobase/pull/11240)) by @2013xile
- **[Skills]** Learn list and edit interactions from a runnable, tested example included with the application development Skills. ([#11222](https://github.com/nocobase/nocobase/pull/11222)) by @chenos
- **[Background jobs]** Redis queues now require an explicitly registered commercial Server plugin, while in-process Memory queues remain available without Redis dependencies. ([#11227](https://github.com/nocobase/nocobase/pull/11227)) by @cgyrock
- **[App templates]** Simplify new applications by removing unused client extension entry files from both templates. ([#11228](https://github.com/nocobase/nocobase/pull/11228)) by @chenos

### 🐛 Bug Fixes

- **[App templates]**
  - Template lists distinguish empty data, unmatched filters, denied access and request failures, with clear recovery actions and a verified source upgrade path for existing applications. ([#11188](https://github.com/nocobase/nocobase/pull/11188)) by @katherinehhh
  - Prevent misleading loading indicators and table jumps when opening or closing user edit drawers. ([#11218](https://github.com/nocobase/nocobase/pull/11218)) by @chenos
- **[Agents]**
  - Keep active agent conversations connected when returning, synchronize saved replies when recovery is unavailable, and clear pending browser subscriptions after confirmed completion. ([#11205](https://github.com/nocobase/nocobase/pull/11205)) by @2013xile
  - Let runners find eligible work behind up to 150 queued candidates when earlier work cannot run on them. ([#11210](https://github.com/nocobase/nocobase/pull/11210)) by @2013xile
  - Keep a run's displayed status current when it changes while its details are first loading. ([#11226](https://github.com/nocobase/nocobase/pull/11226)) by @2013xile
  - Browse runtime runs in pages of twenty with exact totals, open owned conversations by name, and keep status and quota badges consistent. ([#11238](https://github.com/nocobase/nocobase/pull/11238)) by @2013xile
  - Preserve conversation completion history when marking messages as read. ([#11251](https://github.com/nocobase/nocobase/pull/11251)) by @2013xile
  - Keep supported Agent reasoning defaults for conversations, fall back to tool defaults when unavailable, and explain when a manual selection cannot be applied. ([#11255](https://github.com/nocobase/nocobase/pull/11255)) by @2013xile
- **[Release management]** Keep generated first administrator credentials until they are saved or the app is removed. ([#11219](https://github.com/nocobase/nocobase/pull/11219)) by @2013xile
- **[Agent sessions]**
  - Keep session page toolbars aligned with full session lists and let users fold and reopen the sidebar. ([#11223](https://github.com/nocobase/nocobase/pull/11223)) by @Molunerfinn
  - Long hashes, URLs and words without spaces in your messages to an agent now wrap inside the message bubble instead of cutting off the start of each line. ([#11241](https://github.com/nocobase/nocobase/pull/11241)) by @app/nocobase-studio
- **[Projects]** Keep attachment evidence reads bounded for tasks with long file histories. ([#11246](https://github.com/nocobase/nocobase/pull/11246)) by @app/nocobase-studio
- **[Demo mode]** Recover settled daily demo reset failures safely and advance queued mailbox cleanup without repeating successful daily resets. ([#11248](https://github.com/nocobase/nocobase/pull/11248)) by @gchust
- **[App foundation]**
  - Combine duplicate Settings groups and report physical foreign keys separately from logical relationship fields. ([#11253](https://github.com/nocobase/nocobase/pull/11253)) by @katherinehhh
  - Identify API traffic sources in request logs while keeping query context bounded and excluding sensitive parameters. ([#11254](https://github.com/nocobase/nocobase/pull/11254)) by @2013xile
- **[Skills]** Plan frontend and backend together from the start, streamline routine CRUD development, and verify complete application features without routine design approval pauses. ([#11260](https://github.com/nocobase/nocobase/pull/11260)) by @chenos
- **[Permissions]** Align permission data ranges across operations and groups, with consistent selector widths and responsive layouts. ([#11262](https://github.com/nocobase/nocobase/pull/11262)) by @katherinehhh

## [nocobase-v3-beta/2026-10-28.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-10-28.2)

### 🎉 New Features

- **[Demo mode]** Improve demo account roles and reset layout, and let applications share mode checks and block requests that cause external effects. ([#11204](https://github.com/nocobase/nocobase/pull/11204)) by @gchust

### 🐛 Bug Fixes

- **[Agents]** Keep saved progress messages current and live runner replies visible during conversation refreshes. ([#11202](https://github.com/nocobase/nocobase/pull/11202)) by @2013xile
- **[Demo mode]** Deployments no longer require the Demo Mode writable collections variable. ([#11207](https://github.com/nocobase/nocobase/pull/11207)) by @2013xile

## [release-beta/2026-10-28.1](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-28.1)

### 🎉 New Features

- **[Agents]** Manage Runner Agent conversations with task links, queued messages and usage, and change agents while keeping conversation history ([#11189](https://github.com/nocobase/nocobase/pull/11189)) by @2013xile
- **[Release management]** Download release archives and distinguish preview and test environments with their App counts ([#11190](https://github.com/nocobase/nocobase/pull/11190)) by @2013xile
- **[App templates]** Prevent duplicate form and standard action submissions in template applications, with safe retries and coordinated upgrades for customized applications. ([#11192](https://github.com/nocobase/nocobase/pull/11192)) by @katherinehhh
- **[Client]** Show form validation reasons beside fields, automatically locate editable errors, and preserve input after failed submissions in application templates. ([#11193](https://github.com/nocobase/nocobase/pull/11193)) by @katherinehhh

### 🚀 Improvements

- **[Permissions]** Make role permissions easier to scan with standard top tabs, compact checkbox groups, menu routes and global grant-status filtering. ([#11201](https://github.com/nocobase/nocobase/pull/11201)) by @katherinehhh

### 🐛 Bug Fixes

- **[App templates]**
  - Recover invalid list pages after deletions while preserving filters, ordering and detail-return context. ([#11186](https://github.com/nocobase/nocobase/pull/11186)) by @katherinehhh
  - Preserve template list sorting, page sizes and source tabs when returning from details, with documented source upgrades for customized applications. ([#11187](https://github.com/nocobase/nocobase/pull/11187)) by @katherinehhh
- **[Demo mode]** Keep language and appearance choices made through the Users preference API independent per demo visitor session while preserving ordinary deployment behavior. ([#11191](https://github.com/nocobase/nocobase/pull/11191)) by @gchust
- **[Skills]** Allow agents to develop App-local plugins without publication and run the plugin Skill's CLI testing example with published npm packages. ([#11194](https://github.com/nocobase/nocobase/pull/11194)) by @chenos
- **[Interface]**
  - Keep workflow node titles readable by displaying configuration actions as compact icon buttons. ([#11195](https://github.com/nocobase/nocobase/pull/11195)) by @mytharcher
  - Place the file preview download button beside the filename instead of at the right edge of the dialog. ([#11196](https://github.com/nocobase/nocobase/pull/11196)) by @mytharcher
- **[Agents]**
  - Confirm the final Runner Agent selection together with the message, avoiding switch notices for unused selections. ([#11198](https://github.com/nocobase/nocobase/pull/11198)) by @2013xile
  - Clear a task-linked conversation question when the corresponding task resumes, while preserving newer questions and unread replies. ([#11203](https://github.com/nocobase/nocobase/pull/11203)) by @2013xile

## [release-beta/2026-10-27.1](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-27.1)

### 🎉 New Features

- **[Plugin development]** Create plugins, including custom scoped plugins, directly inside an existing application's packages workspace without a NocoBase source checkout. ([#11175](https://github.com/nocobase/nocobase/pull/11175)) by @chenos

### 🚀 Improvements

- **[Skills]** Provide plugin development guidance with the App's installed version and guide upgrades away from older global Skills. ([#11178](https://github.com/nocobase/nocobase/pull/11178)) by @chenos

## [release-beta/2026-10-26.3](https://github.com/nocobase/nocobase/releases/tag/release-beta%2F2026-10-26.3)

### 🎉 New Features

- **[CLI]** Support private shared packages in application workspaces, including development updates, package checks, and standalone deployment. ([#11170](https://github.com/nocobase/nocobase/pull/11170)) by @chenos

### 🚀 Improvements

- **[Plugin development]** Install editable File and Notification UI from the UI Library, with bundled translations, as plugin-owned Registry recipes and the scaffold's Registry capability are retired. ([#11173](https://github.com/nocobase/nocobase/pull/11173)) by @chenos

### 🐛 Bug Fixes

- **[App templates]** Preserve list searches, filters and pagination when returning from detail pages in template applications. ([#11177](https://github.com/nocobase/nocobase/pull/11177)) by @katherinehhh
