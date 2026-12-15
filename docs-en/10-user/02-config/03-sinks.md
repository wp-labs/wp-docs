# Sink Configuration


## Directory and File Organization
- sink_root: Typically `<case>/sink` within use cases
  - business.d/**/*.toml: Business group routes (scenario outputs, supports subdirectories)
  - infra.d/**/*.toml: Infrastructure group routes (default/miss/residue/error/monitor, supports subdirectories). Group names must be one of these five; `intercept` has been removed from the runtime and is ignored if written
  - defaults.toml: Default group-level expectations [defaults.expect]

- connectors/sink.d/*.toml: Connector definitions (loader searches upward from sink_root for the nearest such directory)


## Route File Format
- Top level
  - version (optional)
  - sink_group
    - name: Group name (string)
    - oml / rule: Flat notation recommended; can be string or string array; used for matching models or rules
    - expect: Optional, group-level expectation (overrides defaults)
    - sinks: Array, each item is a single sink definition
- Single sink fields
  - name: Name of this sink (unique within group); falls back to [index] if not provided
  - connect: References connector id (backward compatible with `use`/`connector`)
  - params: Whitelist override of connector default parameters (keys must be in connector allow_override list)
  - expect: Optional, single sink expectation (only ratio/tol/min/max, mutually exclusive: ratio/tol and min/max cannot be mixed)
  - filter: Optional path to a condition expression file (not an inline expression). The sink is written only when the evaluation result equals `filter_expect` (default `true`); otherwise this sink is skipped

## Variable Example

```toml
version = "2.0"

[sink_group]
name = "mysql_${ENV}"
oml = ["*"]

[[sink_group.sinks]]
name = "writer"
connect = "mysql_sink"
tags = ["env:${ENV}"]

[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_${ENV}"
```

Notes:
- Route names, sink names, tags, and string values in `params` can all use `${VAR}`
- Prefer `SEC_` variables for accounts, passwords, DSNs, and tokens
- Variable sources and `sec_key.toml` conventions: [Variables and security dictionary (`${VAR}` / `sec_key.toml`)](08-variables_and_sec_key.md)

## Configuration Examples:
### Infrastructure Group
```toml
version = "2.0"
[sink_group]
name = "default"

[[sink_group.sinks]]
name = "default_sink"
connect = "file_kv_sink"
params = { base = "./out", file = "default.dat" }
```

### Business Group (filter)
```toml
version = "2.0"

[sink_group]
name = "/sink/filter"
oml  = ["/oml/sh*"]

[[sink_group.sinks]]
name = "all"
connect = "file_kv_sink"
params = { base = "./out/sink", file = "all.dat" }

[[sink_group.sinks]]
name = "safe"
connect = "file_kv_sink"
filter = "./sink/business.d/filter.conf"   # Write to safe when expression is true
params = { base = "./out/sink", file = "safe.dat" }
```


## Notes
- Naming Rules
  - Group name: sink_group.name (e.g., /sink/example/simple)
  - Sink name: name (unique within group; falls back to [0]/[1]/... by index when not explicitly provided)
- Filter Semantics
  - `filter` is the delivery condition for that sink: read the expression file and write only when the result equals `filter_expect` (default `true`)
  - When the result does not match, only that sink is skipped; nothing is forwarded to intercept (that infrastructure group has been removed)
  - Each sink can set filter independently; independent of expect
  - Do not put `filter` on `[sink_group]`; unknown fields fail route loading




## Validation Tips
- Denominator determination:
  - basis = total_input: Total input
  - basis = group_input: Sum of line counts of each sink in the group (or group input in stats)
  - `basis = "mdl:<name>"`: By named model. `basis = "model"` cannot be parsed from config. Offline validation still uses the sum of sink line counts in the group as the denominator and does not split by model name
- min_samples: When denominator is 0 or less than this value, group validation is ignored (prints warning, does not fail)
- Route files have no standalone `fmt` field. Output format comes from connector params; built-in file sinks keep `fmt` out of `allow_override`, so route `params` cannot change it. To change format: switch to the matching built-in id (e.g. `file_json_sink` / `file_kv_sink`), or add another connector under `connectors/sink.d/*.toml` (new `id`, `type = "file"`, put the target `fmt` in `[connectors.params]`). See [File Sink](../05-connectors/02-sinks/12-file_sink.md).

## Common Troubleshooting
- Connector not found: Check if corresponding id exists in connectors/sink.d; run `wproj model sinks` to inspect sink groups and routes
- Override parameters not effective: Check allow_override whitelist
- `${VAR}` not substituted: Check whether the parent process injected the variable map, then spelling and `sec_key.toml` / environment values
- Filter not effective:
  - Paths open relative to the process working directory, not the route file directory
  - Logs will print "found path / not found filter ..."
  - Expressions are parsed by `WarpConditionParser`; test with simple expressions first
