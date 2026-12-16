# WarpFusion and WFL

User docs for WarpFusion / WFL, aligned with warp-fusion **`0.20.1-alpha`** (engine wp-reactor **v2.17.1**).

Full install, Schema, WFG, and Admin remain in the **warp-fusion** repo under `docs/useage/`; they are not duplicated here.

## Language (syntax / functions)

| Doc | Contents |
|-----|----------|
| [WFL Syntax Reference](./04-wfl-syntax.md) | Rule skeleton, `match`/`seq`/`any`/`on each`/`stats`, `|>`/`join`/`conv`/`limits`, file-level declarations, expressions and lifecycle |
| [WFL Functions Reference](./05-wfl-functions.md) | Built-in function index (aggregates, string, hash, numeric, time, collections, …) |

## Recent capability notes

| Doc | Version | Contents |
|-----|---------|----------|
| [Per-record sink filter](./01-sink-filter.md) | 0.18.0 / 0.18.1 | Sink `filter` / `.cond` comments (**not** WFL) |
| [severity and lifecycle](./02-severity-lifecycle.md) | 0.14–0.16 | Value tiers, lifecycle fields, wfgen pairing |
| [`wfl explain`](./03-wfl-explain.md) | 0.20.1-alpha | `wfl explain` flags and resolve / severity rendering |

## Boundary with WarpParse

- Parse and extract: see [WPL](../03-wpl/index.md) / [OML](../04-oml/index.md)
- Sink routing and shared `filter` semantics: see [Sinks Routing](../05-connectors/02-sinks/02-routing.md); [01-sink-filter.md](./01-sink-filter.md) covers wfusion-side usage
