# Measuring the panel's first opening

The Agent panel is a separate chunk (`client/panel/chat-panel.ts` and what it imports), so the first opening after a page load waits for its code. `client/shell/panel-preload.ts` loads that code, together with the queries its first screen reads (`chatKeys.agents`, `chatKeys.models` and the first page of `chatKeys.list({ archived: false })`), into `agentsQueryClient()`: once the page has loaded, its own requests have settled and the browser is idle, when the header button is hovered or focused, and when the panel opens. Until the code arrives, `client/shell/panel-placeholder.tsx` renders a box of the panel's size in its place, with the panel's id and marker so that ⌘J / Ctrl+J and Escape treat it as the panel.

## Where the time went

Before this change, a first click showed nothing for about 315 ms with an unthrottled network, although the chunk arrived in about 65 ms and the main thread had no long task. The panel was a `React.lazy` component under `<Suspense fallback={null}>`: React commits a suspended boundary's content no sooner than 300 ms after its fallback, so even a chunk already in the HTTP cache waited out the throttle. Under Fast 4G the code was 36 files and about 400 KB, which the HTTP/1.1 server delivered through six connections in about 1.2 s; the panel's own requests (`chatAgents`, `models`) started only after it rendered, and the conversation list only when the history opened.

The panel is now loaded through a module-level promise rather than `lazy()`, so a loaded panel renders in the same commit, and the placeholder is ordinary state rather than a Suspense fallback. The chunk is imported from `chat-panel` rather than the `client/panel/` entry, which also re-exported the conversation page and the workspace.

`react-markdown` with `remark-gfm` (160 KB) stays in the panel's chunk. A restored conversation renders its messages through it on the first frame, and lazy-loading it would trade a short delay in the rare cold click for a visible re-render of every message. Mermaid is already loaded only for a diagram.

The panel's chunks parse off the main thread (24–51 ms in the background); on the main thread they compile in under 1 ms and evaluate in 5–6 ms, with no task over 7 ms (Chrome traces, three runs each). With the preload this happens while the page is idle rather than after the click.

## Method

The Default template was built with `pnpm build` at the baseline and at this change and each started from `dist/server/standalone.js` on its own SQLite database, seeded the same way through the API: a model service, so that the online agent can chat, and an ordinary member without administration rights who owns 30 conversations titled `Quarterly order review 01`–`30`. A Playwright 1.62 script outside the repository drove Chromium headless with an empty cache for every run: it signed the member in through the API, opened the home page, waited for the Agent button, then clicked it either at once (`immediate`) or after network idle plus 3 s (`idle`). It then clicked the history button as soon as it appeared, waited for the row `Quarterly order review 15` (`selectable`), clicked it and waited for the conversation's title in the header (`selected`). Times run from the `pointerdown` on the Agent button and include Playwright's own wait for each control to be actionable. `visible` is when the placeholder or the panel first measured over 100 × 100 px. Fast 4G used the DevTools preset (165 ms latency, 8.1 Mbit/s down) through `Network.emulateNetworkConditions`. LCP and the waterfall come from the `idle` runs, where LCP was final before the click; the requests compared are those that started before LCP, with their start and end relative to navigation. Each figure is the median of 7 runs, with the range in brackets, desktop at 1440 × 900 and phone at 390 × 844.

## Results

Ubuntu, 6 cores, 17 GB, Node.js 24.22; baseline `0b4a9ea7b17`.

| Case                                  | Visible before → after | Conversation selectable before → after | Conversation open before → after |
| ------------------------------------- | ---------------------: | -------------------------------------: | -------------------------------: |
| Desktop, no throttling, after idle    |            322 → 28 ms |                           885 → 159 ms |                     967 → 246 ms |
| Desktop, no throttling, click at once |            322 → 11 ms |                           884 → 183 ms |                     969 → 266 ms |
| Desktop, Fast 4G, after idle          |          1,257 → 29 ms |                         1,640 → 146 ms |                   1,871 → 381 ms |
| Desktop, Fast 4G, click at once       |           1,589 → 9 ms |                       2,126 → 1,882 ms |                 2,359 → 2,106 ms |
| Phone, no throttling, after idle      |            333 → 33 ms |                           897 → 268 ms |                   1,000 → 370 ms |
| Phone, Fast 4G, click at once         |          1,607 → 10 ms |                       2,137 → 1,895 ms |                 2,385 → 2,136 ms |

The home page did not get slower. Its LCP element is the example prompt's text on both versions; LCP was 288 [272–304] → 284 [276–296] ms unthrottled, 3,708 [3,684–3,716] → 3,708 [3,700–3,732] ms under Fast 4G, and 272 [252–312] → 264 [256–272] ms on the phone. Every request of the page that started before LCP (the document, the entry script and style, the locales, the session, preferences, permissions, attention and unread counts, and the home page's chunks and logos) started and finished within a few milliseconds of the baseline; the last of them, the unread count, finished at 261 → 253 ms and 3,822 → 3,827 ms. The preload's first request started at 1,743 [1,735–1,760] ms unthrottled and 5,002 [4,997–5,017] ms under Fast 4G, after LCP in every run: it waits for one second without a finished request of the page (ten seconds at most). Started at the load event instead, it overlapped the end of the page's loading under Fast 4G and delayed the dark logo from 3,878 to 5,038 ms.

Once per signed-in page load, the preload costs three small requests (`chatAgents`, `models`, the first page of `conversations`), the last only once the realtime topic is subscribed, and the panel's static files, which the browser caches; hovering the button or opening the panel later issues no further prefetch, and a person with data saving on skips it. Opening the panel issues the same `chatAgents` and `models` requests as before, served from the cache while `models` revalidates.

The remaining 1.9 s of a cold click under Fast 4G is the panel's code still downloading; the placeholder covers it. An HTTP/2 front end or compression, which this local server had neither of, shortens it further.
