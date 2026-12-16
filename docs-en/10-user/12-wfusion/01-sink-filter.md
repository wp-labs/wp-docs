# Per-record sink filter

Introduced in warp-fusion **0.18.0-alpha** (expressions) and **0.18.1-alpha** (whole-line `.cond` comments); verified against current **0.20.1-alpha** sources.  
Shares `wp-sink-filter` with warp-parse; semantics match [Sinks Routing](../05-connectors/02-sinks/02-routing.md). This page covers wfusion-side usage.

## What it does

A rule has a single `yield`; `firing` / `resolved` land in the same window.  
To split alerts and recoveries across sinks at delivery time, set `filter` (path to an expression file) on `[[sink_group.sinks]]` — no need for a second inverted rule.

```toml
[sink_group]
name = "alert_split"
windows = ["lifecycle_alerts"]

[[sink_group.sinks]]
connect = "file_json"
name = "firing_lane"
filter = "filters/firing.cond"

[sink_group.sinks.params]
file = "alerts_firing.ndjson"

[[sink_group.sinks]]
connect = "file_json"
name = "resolved_lane"
filter = "filters/resolved.cond"

[sink_group.sinks.params]
file = "alerts_resolved.ndjson"
```

```text
# filters/firing.cond
$__wfu_status == chars(firing)

# filters/resolved.cond
$__wfu_status == chars(resolved)
```

| Field | Description | Default |
|-------|-------------|---------|
| `filter` | Path to the expression file. Relative paths resolve against the **work root** (absolute paths also OK) | none (no filter) |
| `filter_expect` | `true` = deliver on match; `false` = deliver on non-match | `true` |

Work root defaults to the directory containing the config file; if the config path is `conf/wfusion.toml`, that is the parent of `conf/`. `--work-dir` overrides it.

> `__wfu_status` is usually produced by rules that declare `resolve`. When `limits.max_instances` rejects a new episode, a firing may still be emitted without episode tracking fields and without a matching `resolved`. Records without lifecycle / status fields will not match the filters above. To send status-less records to a fallback sink, use `isset($__wfu_status)` with `filter_expect = false`.

## Expression

- Comparison: `==` `!=` `>` `>=` `<` `<=`, wildcard `=*`
- Logic: `&&` `||` and parentheses
- Existence: `isset($field)`
- Literals: `chars` / `symbol` / `int`(`digit`) / `float` / `bool` / `ip` / `time`

`time(...)` supports `%Y-%m-%d %H:%M:%S%.f`, `%Y-%m-%dT%H:%M:%S%.f`, `%Y/%m/%d %H:%M:%S%.f`, CLF (`%d/%b/%Y:%H:%M:%S`), RFC 3339, and RFC 2822.

Other WPL types (e.g. `ip_net`) are unsupported and fail at load time.

## `.cond` comments (≥ 0.18.1-alpha)

Whole lines that start with `#` or `//` (optional leading whitespace) and blank lines are ignored.  
`#` / `//` inside literals (e.g. `chars(#tag)`, `chars(http://a/b)`) are kept.  
**Inline trailing comments are not supported.** A file that is only comments / empty → startup failure.

## Evaluation order

```text
rule output → filter → fields projection → wf_meta_disable → send
```

`filter` runs before projection and `wf_meta_disable`, so you can branch on meta fields such as `__wfu_status` even when the sink does not emit them.

## Failure behavior

| Case | Behavior |
|------|----------|
| Missing / empty / syntax-error file | **Startup failure** |
| Configured on blackhole / discard / devnull | **Startup failure** |
| Sinks that deliver raw strings | Call-time error; not silently passed |

Empty batches after filtering do not touch the sink (no empty file creation).

Fuller detail: warp-fusion repo `docs/useage/config/sink.md` (“per-record routing”).
