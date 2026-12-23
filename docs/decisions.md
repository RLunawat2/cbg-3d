# Decisions
| # | Stage | Decision | Why |
|---|---|---|---|
| 1 | 0 | Dev server on port 5180, strict | 5173 is in use by another program on this computer |
| 2 | 0 | Playwright drives the installed Edge (`channel: msedge`) | Needed for the repeatable "every item opens" check; avoids a browser download |
| 3 | 0 | Plain TypeScript + DOM, no UI framework | Few panels; keeps the app small and the 3D loop simple |
| 4 | 0 | WebGLRenderer, not WebGPU | Works on the widest range of ordinary computers |
