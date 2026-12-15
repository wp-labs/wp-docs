# Warp Parse CLI Usage Guide

## Scope

This document explains how the current Warp Parse binaries are intended to be used in day-to-day work: local rule debugging, project checks, data generation, runtime operations, and rescue handling.

For adjacent topics:

- [Product Overview](../overview/product.md)
- [Runtime admin](../operations/admin.md)
- [Project sync SOP](../operations/project-sync.md)

## Tool Roles

Warp Parse currently exposes four main binaries:

- `wparse`: main runtime entry
- `wpgen`: test-data generator tool
- `wproj`: project and operations tool
- `wprescue`: rescue processing entry

Quick help:

```bash
wparse --help
wpgen --help
wproj --help
wprescue --help
```

## CLI Topic Pages

| Document | Description |
|----------|-------------|
| [`wparse` runtime](runtime.md) | Runtime and batch |
| [`wpgen` generator](generator.md) | Generators |
| [`wproj` project tool](project.md) | Project init and checks |
| [`wprescue`](rescue.md) | Rescue data |

## Recommended Flows

Local development:

1. `wproj init`
2. `wpgen conf init` and `wpgen conf check`
3. `wpgen rule` or `wpgen sample`
4. `wproj check --what wpl`
5. `wparse batch`
6. `wproj model route` and `wproj data stat`

Operations:

1. `wproj conf update`
2. `wproj check --what wpl --fail-fast`
3. `wproj engine status`
4. `wproj engine reload`
5. `wproj engine status`
6. `wproj rescue stat` if needed

## Current Boundaries

- `wparse` currently exposes `daemon` and `batch` only
- `wprescue` currently supports `batch` only
- `wproj rule` is not yet a full rule workbench
- Detailed config-field behavior should still be documented in dedicated config docs
