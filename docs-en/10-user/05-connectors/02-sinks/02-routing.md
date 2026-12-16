# Sinks Routing
<!-- Role: Configuration User | Last Verified: 2025-12-11 -->

Objective
- Configure routing distribution based on directory-style routes (business.d/infra.d); understand the differences between business groups and infrastructure groups and naming rules.

Core Concepts (single point definition: `../02-config/04-sinks_config.md`)
- Business group business.d: For scenario outputs.
- Infrastructure group infra.d: System-level outputs (default/miss/residue/error/monitor).

Directories and Naming
- Business groups: `$SINK_ROOT/business.d/**/*.toml`, supports recursive subdirectories; one group per route file.
- Infrastructure groups: `$SINK_ROOT/infra.d/**/*.toml`, supports recursive subdirectories; fixed group names (default/miss/...).
- Connectors: Search upward from `$WORK_ROOT/models/sinks` for the nearest `connectors/sink.d/*.toml`.

Minimal Example (business group)
```toml
version = "2.0"
[sink_group]
name = "/sink/demo"
oml  = ["/oml/example/*"]
parallel = 1

[[sink_group.sinks]]
name = "file_out"
connect = "file_json_sink"   # Connector id
params = { file = "demo.json" }
```


Infrastructure Group Example (default)
```toml
version = "2.0"
[sink_group]
name = "default"

[[sink_group.sinks]]
name = "default_sink"
connect = "file_json_sink"
```

## Group and sink fields

Common `[sink_group]` fields (route files map to `wp-config` `RouteGroup`):

| Field | Description |
|-------|-------------|
| `oml` | Glob against OML output names. Hitting a set name selects all items in that set; hitting `set.item` selects only that item. One WPL rule can therefore bind to multiple groups |
| `rule` | Glob against WPL rule names; binds the rule to this group explicitly |
| `parallel` | Parallelism within the group. Omitted or `0` becomes 1 at runtime; validation requires `<= 10` |
| `tags` | Group-level tags for injection or stats; not used in route matching |
| `wp_meta_disable` | Disable meta fields in text payloads; group-only. Currently `wp_oml_name`, `wp_event_md5` |
| `expect` | Group expectations: `basis` (`group_input` / `total_input` / `mdl:<name>`), `window`, `min_samples`, `mode` (`warn` / `error` / `panic`), `sum_tol`, `others_max` |
| `batch_size` | Business-group batch size. When omitted, uses the memory tier (standard 256). Infra `default` is fixed to 128 after load; `miss` / `residue` / `error` fixed to 1 (route values ignored); `monitor` becomes 1 when omitted |
| `batch_timeout_ms` | Business-group batch timeout (ms), default 300. Infra `default` / `miss` / `residue` / `error` reset to 300 on load |

Conditions belong on individual sinks; `[sink_group]` has no `filter`.

On `[[sink_group.sinks]]`:

| Field | Description |
|-------|-------------|
| `filter` | Path to an expression file, opened relative to the process working directory. Runtime reads and evaluates it; deliver only when the result equals `filter_expect`. Write a path, not an inline expression. wfusion side: [Per-record sink filter](../../12-wfusion/01-sink-filter.md) |
| `filter_expect` | Boolean, default `true`. When `false`, deliver when the condition is false |
| `drop_when_error` | On send failure, drop this record/batch instead of writing a rescue file. Default `false` |
| `expect` | Coverage ratio: `ratio` + `tol`, or `min` + `max` — not both |
| `tags` | Sink-level tags |

## OML set and output names

A single OML model's output name is the model `name`. An `oml` glob matches that name directly.

In an OML set, each `[[item]]` output name is `{set name}.{item name}`. For example, set `web_outputs` with items `x`, `y` yields `web_outputs.x`, `web_outputs.y`.

- `oml = ["web_outputs"]` selects every item in the set
- `oml = ["web_outputs.x"]` selects only `x`
- Longer globs take priority for the same item

`rule` binds directly by WPL rule name. `oml` claims models first, then models resolve back to WPL rules. Both paths may coexist.
