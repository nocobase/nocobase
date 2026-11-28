# Offline component sources

The runtime module Vite integration ships the Base Nova UI recipes and their transitive hooks from the [shadcn/ui registry](https://ui.shadcn.com/r/styles/base-nova/registry.json). The snapshot uses Lucide icons, the application's shared `cn` helper and package-local `#components/ui/` imports. Each host build writes individual registry-item JSON files and their MIT license alongside its runtime module manifest. A consumer can therefore resolve component recipes with networking disabled.
