---
function: Agent model services
---

```json
[
  {
    "key": "model-services.change-endpoint",
    "title": "An operator changes the destination of a model service with a saved API key",
    "expected": "Changing only the path works with the saved key. Testing, fetching models, or saving after a change of protocol, host, or port prompts for the key again. A blank URL uses the provider’s default.",
    "permission": true
  },
  {
    "key": "model-services.list",
    "title": "An operator opens model service settings",
    "expected": "Models shows configured service names and their model visibility.",
    "permission": true
  },
  {
    "key": "model-services.create",
    "title": "An operator registers a model service",
    "expected": "Provider type and name are marked as required, and so is the Base URL when the provider has no address of its own; Save stays disabled until they are filled in. A service with the saved name appears in model settings.",
    "permission": true
  },
  {
    "key": "model-services.save-failure",
    "title": "An operator's model service cannot be saved",
    "expected": "The dialog stays open with everything typed, and the reason stands above the first field."
  },
  {
    "key": "model-services.edit",
    "title": "An operator updates a model service",
    "expected": "The service view shows the saved configuration without exposing its stored secret.",
    "permission": true
  },
  {
    "key": "model-services.add-agents",
    "title": "An operator adds agents for the chat models newly checked in a model service",
    "expected": "The saved message says how many agents were added and names their models, and each newly checked chat model without an agent appears as an enabled Chat Agent in the agent list.",
    "permission": true
  },
  {
    "key": "model-services.add-agents-retry",
    "title": "An operator retries the agents a model service save could not add",
    "expected": "The service stays saved, the message names each model whose agent could not be added and why, and Retry adds only those agents."
  },
  {
    "key": "model-services.discover",
    "title": "An operator refreshes the models from a configured provider",
    "expected": "The returned model choices include models offered by that provider.",
    "permission": true
  },
  {
    "key": "model-services.check",
    "title": "An operator tests a model service connection",
    "expected": "The service shows the connection result for the selected provider.",
    "permission": true
  },
  {
    "key": "model-services.remove",
    "title": "An operator removes a configured model service",
    "expected": "The removed service is no longer available as a model source.",
    "permission": true
  },
  {
    "key": "model-services.find",
    "title": "An administrator finds a model service in a long list",
    "expected": "Searching by name, host or provider and filtering by provider and status narrow the table, shown 20 per page with Previous and Next; when nothing matches, the page says so and Clear filters brings every service back."
  },
  {
    "key": "model-services.validate",
    "title": "An administrator corrects invalid service settings",
    "expected": "An invalid or missing Base URL is marked in red with its reason and holds back Test connection, Fetch models and each model's test; a vector size outside 1 to 8192 stays as typed with a red hint and Save stays disabled until it is fixed. Changing the provider, Base URL or API key clears the fetched models and test results."
  },
  {
    "key": "model-services.unreachable",
    "title": "An administrator adds a Chat Agent's model service that the application server cannot reach",
    "expected": "The form says the provider could not be reached and to check the server's network, proxy or base URL, the API key field is not marked wrong, and no model service is saved."
  }
]
```
