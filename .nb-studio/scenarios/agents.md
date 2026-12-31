---
function: Agent configuration and runs
---

```json
[
  {
    "key": "agents.chat-visible-roles",
    "title": "An agent administrator limits chat to a visible role",
    "expected": "The chat audience picker includes ordinary roles and omits internal system key roles.",
    "permission": true
  },
  {
    "key": "agents.action-scope",
    "title": "An administrator limits an agent’s business and portal actions",
    "expected": "The three action tabs show labels without counts. Business actions and Multi-portal retain their separate selections after the agent is reopened. The agent can use a selected portal action only when the person running it has access to that portal and action.",
    "permission": true
  },
  {
    "key": "agents.action-editor-layout",
    "title": "An administrator reviews an agent's custom actions in its panel",
    "expected": "In the agent's action settings, Business operations, System settings and each portal tab list modules with their operations wrapping by their own width inside the panel, without cut-off names or tags broken across lines."
  },
  {
    "key": "agents.action-settings-menu-order",
    "title": "A person who manages agents finds an agent's System settings action where the settings menu puts it",
    "expected": "In the agent's custom actions, System settings lists modules in the order of the System settings menu, the same as the role editor: AI pages show AI in small grey text above their names, the Roles & permissions pages show Roles & permissions above theirs, and searching AI lists every AI page. An administrator and a member who may manage agents but not Skills see the same rows, Skills included under AI. Every action can be checked: sensitive and high-risk ones carry a tag, and no action is locked as people only.",
    "permission": true
  },
  {
    "key": "agents.mail-access",
    "title": "An operator lets an agent inspect mail settings",
    "expected": "The agent can list and read the mail settings overview only while both the agent and the operator have read access. Removing the grant blocks a previously available command. The agent cannot retry an administrator’s mail job.",
    "permission": true
  },
  {
    "key": "agents.diagnostics",
    "title": "An administrator configures an agent for read-only troubleshooting",
    "expected": "A new agent starts with no system permissions. Applying the preset and saving grants only reads without a risk tag. The agent cannot manage model services, runtimes, agents or prices until someone checks those actions.",
    "permission": true
  },
  {
    "key": "agents.explicit-ops",
    "title": "An administrator narrows an agent’s system access to runtime information",
    "expected": "After clearing the preset and selecting only Runtimes · View, the saved agent can read runtimes for an authorized operator. Other system actions remain unavailable, and a member without runtime access sees no effective grant.",
    "permission": true
  },
  {
    "key": "agents.personal-usage",
    "title": "A member checks personal usage and runs",
    "expected": "Personal usage and run history show only work the signed-in person started or owns, even for a usage administrator. The administrative usage report remains restricted to authorized readers.",
    "permission": true
  },
  {
    "key": "agents.list",
    "title": "An administrator opens the Agents list",
    "expected": "Chat Agents and Coding Agents appear in one table, each with its kind badge, model, source and state but no Good at column, and the type and state filters and the search narrow the list.",
    "permission": true
  },
  {
    "key": "agents.create",
    "title": "An administrator adds Coding Agents by checking models",
    "expected": "After choosing Coding Agent under Add agent and checking two models of an available coding tool, Add 2 closes the drawer and both appear in Agents as enabled, named \"tool · model\", with the suggested good-at text or none.",
    "permission": true
  },
  {
    "key": "agents.edit",
    "title": "An administrator updates an agent's settings",
    "expected": "Edit in the row menu opens settings with Cancel and Save. Reopening shows the saved name, Good at text, reasoning effort, audience, and the setting for its kind (web search or coding permissions). A viewer opens the same settings with View and sees them as read-only.",
    "permission": true
  },
  {
    "key": "agents.toggle-status",
    "title": "An administrator changes an agent's status from the list",
    "expected": "After choosing Disable or Enable in a Chat or Coding Agent's row menu, a banner names the agent and its new status, and the row appears under the matching status filter.",
    "permission": true
  },
  {
    "key": "agents.add-chat-agent",
    "title": "An administrator adds Chat Agents by checking models",
    "expected": "After choosing Chat Agent under Add agent and checking two chat models of a model service, Add 2 closes the drawer and both appear in Agents as enabled Chat Agents named \"service · model\" with no good-at text; a model whose agent is enabled stays in its service checked and locked, reading \"Added as\" with the agent's name, which opens that agent's settings. A manager of agents who cannot read model services still checks and adds the services' enabled chat models, sees no Test connection or Model services link, and no Add model service or Add by model ID.",
    "permission": true
  },
  {
    "key": "agents.add-chat-by-id",
    "title": "An administrator adds a Chat Agent for a model the service does not list",
    "expected": "Under a connected service, Add by model ID with a new case-sensitive ID lists it checked and marked Added by ID, and the footer counts it as added by ID; an empty ID asks for one, an ID whose agent is enabled names that agent, and a listed ID checks its row instead. A search that matches nothing offers Add <ID> to <service> for each connected service. After Add 1 the model appears on the Model services page under that service and as an enabled Chat Agent, while an unchecked or removed ID changes nothing. A service whose provider lists no models shows the ID input open. When two people add different IDs to the same service from their own drawers, the service keeps both models. A member without model service management sees no ID entry and is told to ask an administrator when the search matches nothing.",
    "permission": true
  },
  {
    "key": "agents.add-enable-disabled",
    "title": "An administrator enables disabled agents again from Add agent",
    "expected": "A Chat or Coding model whose agent is disabled stays in its source unchecked, marked Disabled and naming the existing agent; checking it with a new model makes the button read Add 1, enable 1. Afterwards the disabled agent is enabled with its name and Good at text unchanged, only the new model becomes a new agent, and the source reads All added once every model's agent is enabled. A disabled agent whose source cannot be used now, or whose model no runtime offers now, cannot be checked, but its name still opens its settings; if its only runtime goes away after it was checked, adding says no runtime offers it any more and leaves the agent disabled.",
    "permission": true
  },
  {
    "key": "agents.add-fix-source",
    "title": "An administrator fixes an unavailable model service from Add agent",
    "expected": "A model service without an API key keeps its place among the services, marked No API key, with the key field above its chat models, which cannot be checked; pasting a wrong key shows the connection error and saves nothing, and a working key leaves the service open, marked Connected, with its chat models ready to check.",
    "permission": true
  },
  {
    "key": "agents.add-service-inline",
    "title": "An administrator adds the first model service from Add agent",
    "expected": "With no model service yet, choosing a provider, pasting an API key and connecting in the drawer, without opening another dialog, shows the new service marked New with its chat models, and the service also appears on the Model services page. A provider that offers no model list is connected by entering a model ID that answers with the key, which then appears checked under the new service; with a wrong key the drawer shows the connection error and no service is saved.",
    "permission": true
  },
  {
    "key": "agents.add-runtime-inline",
    "title": "An administrator connects a runtime from Add agent",
    "expected": "After generating the install command in the drawer and running it on a machine, the drawer lists each coding tool the runtime found as new, already listed with one more runtime, needing sign-in with its command, too old with upgrade advice, or failed with what the tool said; Choose models then shows the ready tool's models to check. When none of the chosen tools is ready the summary names what to fix (sign in, upgrade or look at the failure) and the button reads Later and opens that tool's own section with its fix on top; when none was found the drawer says to install them on the PATH and offers Choose other tools, and Check again shows the tools once the runtime detects them.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.good-at-optional",
    "title": "An administrator clears what an agent is good at",
    "expected": "Saving a Coding Agent or Chat Agent with an empty good-at field keeps it enabled, and reopening its settings shows the Good at field empty.",
    "permission": true
  },
  {
    "key": "agents.unavailable-reason",
    "title": "An administrator finds out why an agent is unavailable now",
    "expected": "Hovering, focusing or tapping the agent's Unavailable now tag shows a tooltip naming the reason and where to fix it: its model not checked as a chat model in its model service, the service turned off, without an API key or deleted, or no runtime online for a Coding Agent; the Source column gives the same reason in short."
  },
  {
    "key": "agents.delete-chat-agent",
    "title": "An administrator deletes a Chat Agent",
    "expected": "After confirming Delete from the Chat Agent's row menu, the agent disappears from the list and the chat picker, and its earlier conversations remain readable. Coding Agents offer Disable in their menu.",
    "permission": true
  },
  {
    "key": "agents.readd-chat-model",
    "title": "An administrator selects a deleted Chat Agent's model again",
    "expected": "Add agent accepts the model selection again under its original service after the corresponding Chat Agent is deleted.",
    "permission": true
  },
  {
    "key": "agents.cancel-run",
    "title": "An authorized operator cancels an agent run",
    "expected": "The run's history shows the canceled outcome.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.retry-run",
    "title": "An authorized operator retries a failed agent run",
    "expected": "The task shows a new run attempt for the same requested work.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.reset-workspace",
    "title": "An operator resets a disposable agent workspace",
    "expected": "The next run starts from a fresh workspace for the selected subject.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.usage",
    "title": "An administrator checks agent usage",
    "expected": "The usage page shows the key figures, the daily trend and the per-agent totals of Chat and Coding Agents for the selected period, each agent marked Chat or Coding, and the Agent type filter and Reset filters narrow and restore the report. Searching the person filter finds people beyond the first page, and reopening the filtered URL shows the selected name and the corresponding report.",
    "permission": true
  },
  {
    "key": "agents.usage-chat-turns",
    "title": "A member's Chat Agent conversation shows up in the usage report",
    "expected": "After a member chats with a Chat Agent, the usage page counts the turn under that agent, the member and the model at its model service, and the conversation's own usage shows the same tokens and cost; it is not listed under Other model use.",
    "permission": false
  },
  {
    "key": "agents.usage-history-kept",
    "title": "An administrator deletes a model service and its usage keeps its cost",
    "expected": "After the model service is deleted, the usage page still shows the earlier Chat turns on its models with their cost, and the Prices tab lists the service as Deleted with its prices kept.",
    "permission": true
  },
  {
    "key": "agents.usage-conversation-deleted",
    "title": "A member deletes a conversation and its usage stays in the report",
    "expected": "After the member deletes a Chat conversation, the usage page still counts its turns, tokens and cost under its agent and the member for that period.",
    "permission": false
  },
  {
    "key": "agents.usage-export",
    "title": "An administrator exports the usage report",
    "expected": "Export downloads the report as it is grouped and filtered, as a CSV file with a cost column per currency and the totals last, or as JSON.",
    "permission": true
  },
  {
    "key": "agents.prices",
    "title": "An administrator updates model usage prices",
    "expected": "In the price dialog, the administrator sets the input, output and cache prices, the currency and a note of a chat, embedding or rerank model, or adds a rule for a coding tool; the model and every price show a red asterisk after the label, the currency and the note do not; the Prices tab then shows the saved rates in that currency and the usage page's costs follow them.",
    "permission": true
  },
  {
    "key": "agents.prices-unprice",
    "title": "An administrator removes the price of a model",
    "expected": "After confirming Remove price in the price dialog, the model reads Unpriced on the Prices tab and its usage costs read “—” on the usage page; cancelling the confirmation keeps the price.",
    "permission": true
  },
  {
    "key": "agents.usage-chart-retry",
    "title": "An administrator recovers a usage chart that could not be loaded",
    "expected": "The figures and the table stay readable, the chart's place says it could not be loaded, and after the connection is back Retry shows the chart without reloading the page."
  },
  {
    "key": "agents.prices-conflict",
    "title": "Two administrators change prices at the same time",
    "expected": "The second save made from the older table is refused with a message that someone else changed the prices, the latest prices are shown, a dialog left open on a price that changed asks to load it before saving, and neither administrator's saved price is lost.",
    "permission": true
  },
  {
    "key": "agents.settings-read-vs-manage",
    "title": "AI settings pages open read-only for viewers and editable for managers",
    "expected": "An identity holding only the View action of Agent, Model services, Runtimes, Skills, or Usage sees that page under System settings in read-only mode. Agent rows offer View, and the matching Manage action adds the row menu and Add agent. Direct writes with View alone return 403. A member without any of these grants sees none of the AI settings entries and can still open Chat and Personal settings › Agent.",
    "permission": true
  },
  {
    "key": "agents.chat-allow-list",
    "title": "Only the roles an agent allows may chat with it",
    "expected": "When an agent's chat is limited to certain roles, a member outside them is not offered the agent and a chat or switch to it sent directly is refused, even if the member manages agents; a member holding one of the listed roles can chat with it, and the root administrator can chat with every agent. An agent without a limit is open to every signed-in person.",
    "permission": true
  },
  {
    "key": "agents.conversations-private",
    "title": "A member's conversations stay private to them",
    "expected": "A member's conversation list shows only their own conversations. Another member opening that conversation's URL, or reading it through the API, gets not found and sees none of its messages. Only the owner can share a snapshot of it, and only with a person the application allows.",
    "permission": true
  },
  {
    "key": "agents.owner-edits-own-agent",
    "title": "An editor of their own agents changes only the agents and skills they own",
    "expected": "An identity holding Agents · Edit for related records can change the settings, skills and variables of agents it owns and save skills it created, but another owner's agent and skills are read-only and a change sent directly is refused. It cannot hand its agent to another owner, change who may chat with it, or create and delete skills without Skills · Manage.",
    "permission": true
  },
  {
    "key": "agents.runs-visibility",
    "title": "A member sees and cancels the runs they started, and only managers act on others'",
    "expected": "A member sees, cancels and retries the runs they started or own; another member's run is not found for them. An identity holding Agent · View also sees other people's runs that are not private, but cancelling or retrying them is refused with 403 unless it also holds Agent · Manage. Runs on a private subject stay visible only to the people involved, whatever the grant.",
    "permission": true
  },
  {
    "key": "agents.runner-ownership",
    "title": "A member manages their own runners and only runner managers act on everyone's",
    "expected": "A member can add a personal runner and change or remove the runners they added, but adding a runner shared with the whole team is refused without Runtimes · Manage. Another member's runner shows no machine details (host name, tool paths) to them and cannot be changed. An identity holding Runtimes · Manage can revoke or delete any runner, and the owner is told.",
    "permission": true
  },
  {
    "key": "agents.model-service-keys",
    "title": "Model service keys are never shown, and only managers set them",
    "expected": "An identity holding Model services · View sees each service and whether a key is set, but never the key itself, and cannot add, edit, test or delete services. One holding Model services · Manage can set or replace a key, and still never sees the stored key afterwards. Choosing a service and model for an agent shows only names, for any person allowed to edit that agent.",
    "permission": true
  },
  {
    "key": "agents.usage-scope",
    "title": "A member sees the usage of their own runs and only Usage viewers see everyone's",
    "expected": "Without Usage · View, a member sees usage only for runs and conversations they started or own and no Prices tab. An identity holding Usage · View sees everyone's runs and Chat conversations counted, other people's conversations without their titles, and the prices without any edit, remove or subscription control unless they also hold Usage · Manage.",
    "permission": true
  },
  {
    "key": "agents.add-redetect-tool",
    "title": "An administrator detects a coding tool again after signing it in",
    "expected": "In the section of a tool that needs sign-in, Check again names the runtimes it asks and, once they report it ready, leaves the tool open, marked Available, with its models to check.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agents.team-default",
    "title": "An administrator sets the team default Agent",
    "expected": "The bar above the Agents table lists None and every enabled agent open to all members; after choosing one, a banner confirms it, its row shows a Team default tag, and a member's My default Agent reads System default (that agent). A viewer sees the bar but cannot change it. Choosing None or another agent first lets the former default be deleted or limited to roles.",
    "permission": true
  },
  {
    "key": "agents.open-row",
    "title": "An administrator opens an agent by clicking its row",
    "expected": "Clicking anywhere on a row opens its settings sheet; the row menu still opens on its own. Closing the sheet with unsaved changes asks Discard changes? first, and saving with an empty name shows Enter a name instead of saving."
  },
  {
    "key": "agents.high-risk-actions",
    "title": "An administrator gives an agent a high-risk action",
    "expected": "Follow current user leaves out System settings and high-risk operations, even when the person chatting holds them. Under Custom scope, neither the whole-row and whole-table checkboxes nor the templates check a sensitive or high-risk action. Checking a high-risk one, such as Create under Roles, asks for confirmation and saves; the agent then takes it only for a person whose own roles allow it.",
    "permission": true
  },
  {
    "key": "agents.list-empty",
    "title": "An administrator opens Agents before any agent exists",
    "expected": "The page says there are no agents yet, without a search box, filters or column headers, and Add agent appears once, in the page header."
  },
  {
    "key": "agents.list-no-match",
    "title": "An administrator filters agents down to nothing",
    "expected": "The search box and filters stay in place, and Clear filters under the message lists the agents again. When only disabled agents exist, the page says none is enabled instead of saying there are no agents."
  },
  {
    "key": "agents.list-load-failed",
    "title": "An administrator opens Agents, Model services or Skills while the list cannot be loaded",
    "expected": "The page says the list could not be loaded and offers Retry, without filters, the empty-list text or a button to add an entry. They appear once Retry succeeds."
  }
]
```
