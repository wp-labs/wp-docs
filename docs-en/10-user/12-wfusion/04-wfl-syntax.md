# WFL Syntax Reference

Aligned with current warp-fusion **0.20.1-alpha** / engine **wp-reactor v2.17.1** (`wf-lang`).  
Covers the rule skeleton, main clauses, and expressions; built-ins are in [05-wfl-functions.md](./05-wfl-functions.md).  
`severity` / `resolve` / `emit` semantics: [02-severity-lifecycle.md](./02-severity-lifecycle.md).

Sink-side `.cond` `filter` / `chars(...)` is **not** WFL — see [01-sink-filter.md](./01-sink-filter.md).

## Rule skeleton

```wfl
rule <name> {
    [meta { key = "value" ... }]
    [let name = expr ...]
    events { alias : window_name [&& bool_expr] ... }   // required, non-empty; entries separated by whitespace
    [let name = expr ...]
    <body>                                               // ordinary rules: one of three; or a pattern call
    entity(<type>, <id-expr>)                            // required
    yield <window> [@vN] [: preset...] ( field = expr, ... )  // required
    [conv { ... }]
    [limits { key = value; ... }]
}
```

`<body>` must be exactly one of:

| Form | score | `let` |
|------|-------|-------|
| `match<…> { … } -> score(<expr>)` | required at final stage | allowed |
| `on each <alias> [where <bool>] -> score(<expr>)` | required at final stage | allowed |
| `stats<dur[:fixed\|session]> … { measures }` | implicit 0, no `-> score` | **forbidden** |
| `pattern_name(args)` | expands to `match … -> score(...)` | determined by expanded match |

Rule stages may chain with `|>` across `match` / `on each`; stages may have `join`. `stats` supports neither join nor pipelines. Non-final stages must not write `score`; the final stage must. Ordinary stages may take a trailing `where <bool>` after join; in a pipeline only the final stage may use that trailing filter. The alias `where` on `on each` remains available on every stage. Pattern calls cannot append trailing `where` or `|>`.

File-level also allows: leading `use "path.wfl"` (import another file’s top-level lists; relative paths are relative to the current `.wfl` file’s directory), `pattern`, top-level named lists (`NAME = (value, ...)`, for `expr in NAME` / `expr not in NAME`), `yield preset`, and after rules `test <name> for <rule_name> { input { ... } expect { ... } [options { ... }] }`. Schema files load separately via `--schemas` / runtime config. Patterns substitute `${param}` as text; the body must be `match<…> { … } -> score(...)`; a call expands to that match.  
`_global.wfl` holds only `yield preset` and is not compiled as ordinary rules.

### `events`

```wfl
events {
    s : auth_events
    e : conn_events && e.proto == "tcp"
}
```

Bind conditions use `&&`; there is no WFL keyword `filter`.

### `let`

Read-only derived fields inside a rule, evaluated in declaration order, referenced later by bare name.  
Usable in `on each` / match / deferred join / `close`; **not** in `stats`.  
Per-event fields: `s.tenant_id`. Writing instance functions such as `first` / `last` / `collect_*` in guard / `on each` / `events &&` is a **compile error**, not silent null.

### `entity` / `yield` / `where`

- `entity(type, id)`: type is an identifier or string literal.
- `yield window [: presets] ( … )`: target window required; empty `()` allowed. Multiple presets merge in citation order; explicit rule fields override last. Parameterized presets (`yield preset name <p, q = 1> (… $p …)`) are parseable and checked since v2.15.1.
- Trailing `where <bool>` after join: false or null drops the output. `on each` may also take its own `where` after the alias.
- **`@score` / `@emit_time` / `@__wfu_*` and other `@` variables may appear only in `yield`**; using them in score / entity / `let` / `where` fails compilation.

## `match`

```wfl
match< keys : window > {
    [key { logical = alias.field; ... }]
    on event[<accu>] { steps }          // or on event seq / on event any
    [on close { steps } | and close { steps }]
    [resolve after <dur> ...]
    [severity <name> when <label> <cmp> <number> ...]
    [emit once | emit every]
} -> score(<expr>)
```

### Window

| Form | Mode |
|------|------|
| `k1, k2 : 5m` | sliding (default) |
| `k : 5m : fixed` | fixed |
| `k : session(30s)` | session gap |
| `k : hop(size, slide)` | hop (size must be a positive multiple of slide) |

Duration units: `ms` `s` `m` `h` `d`. The numeric part is an integer (no decimals); positive durations need a unit; only `0` may omit the unit (whether a site accepts 0 is checker-validated). Empty key: `match<:5m>`.

### Three `on event` forms

| Form | Notes |
|------|-------|
| `on event { … }` | Ordered steps; may take `on close` / `and close`, plus `resolve` / `severity` / `emit` |
| `on event<accu> { … }` | Accumulation marker; **mutually exclusive with `resolve`** |
| `on event seq …` / `on event any …` | Ordered chain / unordered co-occurrence; cannot take close/resolve/severity/emit |

`on close` = event path and close path independent; `and close` = both must succeed.

### Steps and pipes

```wfl
[label :] source[.field] [&& guard] | [distinct |] measure cmp threshold ;
has <alias> [&& guard] ;     // equivalent to count >= 1
```

Within one step, a comparison chain must be all `||` or all `&&` (mixing is a parse error).

Match/close pipes (not expression functions):

| Segment | Words |
|---------|-------|
| Transform | `distinct` (requires a field) |
| Measure | `count` `sum` `avg` `min` `max` |
| Compare | `==` `!=` `<` `<=` `>` `>=` |

Thresholds may be compile-time constants, or runtime thresholds via rule-level `let` in the current version. Dynamic thresholds must follow `external(...)`, conversion, and arithmetic limits; under wp-reactor v2.17.1, `external` service names must be string literals, arguments must be literals or foldable numeric constants, and arithmetic also supports `%` (not yet listed in WarpFusion usage docs). `hysteresis` may use runtime thresholds. Detail: warp-fusion repo `docs/useage/rules.md` (“runtime thresholds”). Fielded `count` needs `distinct \| count`.

### `on event seq` / `any`

```wfl
on event seq [consec] [skip = past_last|to_next] {
    has scan;
    has login within 10m;
    not has failed within 5m;
}

on event any {
    scan | count >= 1;
    login | count >= 1;
}
```

- `within`: this step’s completion − previous ≤ dur (first step relative to window start)
- `not` only with `has <alias>` (leading `not` warns: anchored at window start)
- `consec`: strictly adjacent (default allows intervening unrelated events)
- `skip` defaults to `past_last`; `skip = to_next` parses with a warning but **still runs as `past_last`** (no overlapping match)
- `any` does not support `within` / `not` / `consec` / `skip`

`seq` / `any` cannot appear as stages in a `|>` pipeline cascade.

### `resolve` / `severity` / `emit`

Only ordinary `on event { ... }` (not `seq` / `any`); needs `:fixed`, single stage; cannot combine with `<accu>` or `|>`. `resolve` may coexist with a close path; `severity` may not.

```wfl
resolve after 5m hysteresis 10%          // default clock event; wall also allowed
resolve after 5m { cpu: m.cpu | avg < 70; }
severity warning  when cpu >= 80
severity critical when cpu >= 90
emit once                                 // or emit every; default once
```

- `hysteresis` and `{ steps }` are mutually exclusive; explicit recovery steps must mirror on-event source/field/guard/transform/measure and only change comparison and threshold
- No `emit` without `resolve`
- `severity` requires `resolve`; combining with close is a **hard error**; tier names `info` / `warning` / `critical`
- `emit once` (default) emits one regular `firing` per episode; escalate still adds `escalate`. Rules with both close and `resolve` warn: close path does not use the `emit` policy
- `wall` clock is legal but warns (not replayable); shutdown/EOS **does not** synthesize `resolved`

### Join and multi-stage rules

```wfl
events { a : auction_events }
match<id:5m> {
    on event { a | count >= 1; }
} -> score(50.0)
join bid_events reduce maxrow(price) tie(dateTime asc)
    within [a.dateTime, a.expires]
    on a.id == bid_events.auction as winner
    emit at a.expires
```

The following are in-rule fragments. Join sits after a stage’s match / score and before the next `|>` or rule `entity`; multiple joins are allowed. Shape:

```wfl
join <window> [snapshot | anti | asof [within <dur>]]
    [within <dur> | within [<bound>, <bound>]]
    [reduce maxrow(<field>) [tie(<field>[, asc|desc])]
           | minrow(<field>) [tie(<field>[, asc|desc])]
           | last(<field>) | top(<N>, <field>) [as <label>]]
    on <left-field> == <window>.<right-field> [&& ...]
    [as <label>] [emit at <expr>]
```

- Default mode is `inner`; `snapshot`, `anti`, `asof` are explicit. `asof within <dur>` cannot also use interval `within [...]`.
- `within <dur>` is the interval before the left event; `within [lo, hi]` bounds may be durations or left-side absolute time expressions; prefix `<` is open, `<=` or omitted is closed.
- `within` and `reduce` may appear in either order, at most once each.
- `reduce` is optional; `as <label>` only with reduce, after reduce or after the `on` condition. `top(N, field)` requires N > 0; `maxrow` / `minrow` may take `tie(field[, asc|desc])`.
- Right side of `on` must be a field qualified by the target window; join keys must be scalar base types (`digit`, `chars`, `bool`, `time`, `ip`, `hex`) — no `float` or nested paths.
- `emit at <expr>` is deferred join: requires a `within` interval whose upper bound is a left-side absolute time expression; the trigger expression must also satisfy checker constraints.
- Static/provider windows only support default `inner`, `snapshot`, `anti`; no `asof`, time intervals, `reduce`, or `emit at`.

Pipelines use `|>` between stages: intermediate stages omit `-> score(...)`; the final stage must include it. Intermediate output alias is `_in` for later stages. `stats` rules support neither join nor `|>`; pattern calls cannot take `where` or `|>`.

### `conv` output transform

`conv` sits after `yield` and before `limits`; the block must be non-empty; each chain ends with a semicolon:

```wfl
conv {
    sort(-score, event_time) | top(10);
    dedup(entity_id) | where(score >= 50);
}
```

Supports `sort(expr, -expr, ...)`, `top(N)`, `top_ties(N)`, `dedup(expr)`, `where(expr)`; steps in a chain run left-to-right with `|`. `top_ties(N)` requires a preceding `sort`. Current checker requires window mode `fixed` or `hop`, and match keys must not be derived fields or nested paths.

### `limits` resource caps

```wfl
limits {
    max_memory = "512MB"
    max_instances = 10000
    max_throttle = "1000/min"
    on_exceed = throttle
    disk_provider = redb
    max_disk = "20GB"
}
```

At least one entry; semicolons optional. Supported today: `max_memory` (positive + `KB`/`MB`/`GB`), `max_instances` (positive integer), `max_throttle` (`count/unit` with `s`/`sec`/`m`/`min`/`h`/`hr`/`hour`/`d`/`day`), `on_exceed = throttle | drop_oldest | fail_rule`; `disk_provider = redb` and `max_disk` only for keyed `stats` rules, and `max_disk` requires `disk_provider`. Legacy `spill` / `max_spill_bytes` still accepted when valid (with warning) and migrate to `disk_provider` / `max_disk`. Omitting `limits` currently warns in the checker. Capacity guidance: warp-fusion repo `docs/useage/memory-limits.md`.

## `stats` (summary)

```wfl
stats<30m> group by (e.host) {
    e | count as cnt;
    e | avg(cpu) as cpu_avg where e.cpu > 0
}
```

Window defaults to `fixed`; `:session` allowed. Measure words: `count`, `sum`/`sumsq`/`avg`/`min`/`max`/`distinct_count`/`last(field)`, `top(N, field)`.  
`group by` expressions may use `bucket(field, "day"|"hour"|"minute"|"second")`. Numeric tiers are not function calls — write `tier <field> [<b1, <b2, ...]` after `group by`, e.g. `tier e.cpu [<80, <90]`.

## Expressions

Precedence (low → high): `||` → `&&` → `not`/`!` → compare/`in` → `+ -` → `* / %` → unary `-` → primary.

| Form | Syntax |
|------|--------|
| Compare | `== != < <= > >=` (not chained) |
| `in` | `expr in (v, …)` / `expr in NAME` (top-level list) / matching `not in` |
| `if` | `if cond then a else b` (both branches required) |
| `case` | `case subj { "a" \| "b" => x, _ => y }` (`\|` is multi-pattern, not `\|\|`) |
| Call | `name(args)` / `stat.count(...)` / `window.has(...)` |
| Field | `alias.field`, `alias["x"]`, nested indexing |
| System `@` | `@score`, `@emit_time`, `@__wfu_*`, … |
| Literal | numbers, `"string"`, `true`/`false` |
| Structure | `object { k = expr; }` (optional `: type`), `array [ … ]` |

`case` `_` must be last; missing/null subject takes `_`, otherwise no default → null.  
Do not use `match { … }` for value dispatch — `match` is reserved for window matching.

### Common `@__wfu_*` (**yield only**)

| Name | When present |
|------|--------------|
| `@__wfu_id` / `@__wfu_rule_name` / `@__wfu_score` / `@__wfu_entity_type` / `@__wfu_entity_id` | always |
| `@__wfu_status` / `@__wfu_episode_id` / `@__wfu_episode_start_time` | with `resolve`, and episode not rejected by `max_instances` |
| `@__wfu_episode_end_time` | `resolved` records that have episode identity |
| `@__wfu_severity` / `@__wfu_severity_level` / `@__wfu_alert_event` / `@__wfu_alert_value` | with `severity`, and this hit has a tier or the episode previously reached one (later records keep the highest) |
| `@__wfu_prev_severity` | `escalate` with a prior tier |

Full field table: [02-severity-lifecycle.md](./02-severity-lifecycle.md). Also `@score`, `@emit_time`, `@event_first_time`, etc. — yield only.

## Schema types (not functions)

`.wfs` field types: `ip` `digit` `float` `chars` `bool` `time` `hex` `object` `array` `array/T`.  
**Streaming windows** may declare `object` / `array` / `array/T`; what is forbidden is object/array on **`window<provider>`** (not yet supported). Output windows may use structured types.  
WFL has no `chars()` / `digit()` type constructors (those belong to sink filter / schema hints).
