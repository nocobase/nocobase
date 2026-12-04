# Measuring the panel's first opening

The Agent panel is a separate chunk (`client/panel/chat-panel.ts` and what it imports), so the first opening after a page load waits for its code. `client/shell/panel-preload.ts` loads that code, together with the queries its first screen reads (`chatKeys.agents`, `chatKeys.models` and the first page of `chatKeys.list({ archived: false })`), into `agentsQueryClient()`: once the page has loaded and the browser is idle, when the header button is hovered or focused, and when the panel opens. Until the code arrives, `client/shell/panel-placeholder.tsx` renders a box of the panel's size in its place.

## Where the time went

Before this change, a first click showed nothing for about 315 ms with an unthrottled network, although the chunk arrived in about 65 ms and the main thread had no long task. The panel was a `React.lazy` component under `<Suspense fallback={null}>`: React commits a suspended boundary's content no sooner than 300 ms after its fallback, so even a chunk already in the HTTP cache waited out the throttle. Under Fast 4G the code was 36 files and about 400 KB, which the HTTP/1.1 server delivered through six connections in about 1.2 s; the panel's own requests (`chatAgents`, `models`) started only after it rendered, and the conversation list only when the history opened.

The panel is now loaded through a module-level promise rather than `lazy()`, so a loaded panel renders in the same commit, and the placeholder is ordinary state rather than a Suspense fallback. The chunk is imported from `chat-panel` rather than the `client/panel/` entry, which also re-exported the conversation page and the workspace.

`react-markdown` with `remark-gfm` (160 KB) stays in the panel's chunk. A restored conversation renders its messages through it on the first frame, and lazy-loading it would trade a short delay in the rare cold click for a visible re-render of every message. Mermaid is already loaded only for a diagram.

## Method

The Default template was built with `pnpm build` and started from `dist/server/standalone.js` on SQLite with only the initial administrator, so the panel shows a new conversation without agents and an empty conversation list. A Playwright 1.62 script outside the repository drove Chromium headless with an empty cache for every run: it signed in through the API, opened the home page, waited for the Agent button, then clicked it either at once (`immediate`) or after network idle plus 3 s (`idle`). Fast 4G used the DevTools preset (165 ms latency, 8.1 Mbit/s down) through `Network.emulateNetworkConditions`. In the page, a `pointerdown` listener recorded the click, and a `MutationObserver` with `requestAnimationFrame` recorded when the placeholder or the panel first measured over 100 × 100 px (`visible`), and when the panel had no skeleton or loading status, an enabled message box and its agent notice (`ready`). The history time runs from clicking the history button to the list with no skeleton. LCP comes from the `idle` runs, where it was final before the click. Each figure is the median of 7 runs, desktop at 1440 × 900 and phone at 390 × 844.

## Results

Ubuntu, 6 cores, 17 GB, Node.js 24.22; baseline `0b4a9ea7b17`.

| Case                                  | Visible before → after | Ready before → after | History before → after |
| ------------------------------------- | ---------------------: | -------------------: | ---------------------: |
| Desktop, no throttling, click at once |             318 → 7 ms |          336 → 44 ms |             68 → 58 ms |
| Desktop, no throttling, after idle    |            316 → 23 ms |          335 → 23 ms |             68 → 59 ms |
| Desktop, Fast 4G, click at once       |           1,569 → 6 ms |     1,747 → 1,499 ms |            234 → 59 ms |
| Desktop, Fast 4G, after idle          |          1,251 → 24 ms |        1,426 → 24 ms |            236 → 59 ms |
| Phone, no throttling, click at once   |             333 → 7 ms |          348 → 48 ms |             70 → 60 ms |
| Phone, Fast 4G, click at once         |           1,611 → 6 ms |     1,783 → 1,512 ms |            236 → 60 ms |

The home page did not get slower: FCP stayed at 24–36 ms unthrottled and 860–868 ms under Fast 4G, LCP at 284 → 284 ms and 3,708 → 3,712 ms, and the button appeared at 238–245 ms and 3,326–3,334 ms. The idle preload started right after the load event (277 ms, and 3,333 ms under Fast 4G). Once per signed-in page load, it costs three small requests (`chatAgents`, `models`, the first page of `conversations`), the last only once the realtime topic is subscribed; hovering the button or opening the panel later issues no further prefetch, and the panel's static files, which the browser caches; a person with data saving on skips it. Opening the panel issues the same `chatAgents` and `models` requests as before, served from the cache while `models` revalidates.

The remaining 1.5 s of a cold click under Fast 4G is the panel's code still downloading; the placeholder covers it. An HTTP/2 front end or compression, which this local server had neither of, shortens it further.
