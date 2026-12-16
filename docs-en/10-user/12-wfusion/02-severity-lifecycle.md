# Value-tier severity and alert lifecycle fields

Introduced in warp-fusion **0.14.0–0.16.1-alpha**; current warp-fusion **0.20.1-alpha** locks **wp-reactor v2.17.1**.

## `severity` value tiers

Grade the same alert by metric value. **Escalation keeps identity** (shared `__wfu_episode_id`).

```wfl
events { m : metrics }
match<host:1m:fixed> {
    on event { cpu: m.cpu | avg >= 80; }
    resolve after 5m hysteresis 10%
    severity warning  when cpu >= 80
    severity critical when cpu >= 90
    emit once
}
```

Notes:

- Form: `severity <name> when <label> <cmp> <number>`
- The name after `when` is an **`on event` branch label** (`cpu:` above), not a bare field name
- **Requires** `resolve`; using only an event path with `on close` / `and close` is a hard error
- Tier vocabulary: `info < warning < critical` (subset OK; unknown / duplicate names error)
- Hit takes the **globally highest** tier (declaration order irrelevant); tiers **only escalate, never de-escalate**
- On escalate, even with `emit once`, an extra `escalate` record is emitted with the same `__wfu_episode_id`
- `emit once` (default): one regular `firing` per episode; escalate still appends. Use `emit every` for per-window heartbeats
- For `emit every`, `__wfu_severity` and `__wfu_alert_value` keep the highest tier reached and the metric reading when that tier was entered. Later same-tier readings do not refresh that value, so it is not necessarily the episode numeric max
- `score(<label>)` on firing / escalate uses the current hit. Resolved rows inject the retained highest-tier reading back onto the label, so `score(<label>)` on resolved uses that reading

### `resolve` constraints (summary)

- Needs `:fixed`, single stage; cannot combine with `on event<accu>` / `|>`
- `hysteresis <pct>%` and `{ steps }` are mutually exclusive; pct ∈ **(0, 100)**; `hysteresis` requires exactly one `on event` step (that step may have multiple `&&` / `||` predicates, but no branch-level `&& guard`); comparisons only `>` `>=` `<` `<=`
- Explicit `{ steps }` must mirror on-event source/field/guard/transform/measure and only change comparison and threshold
- Clock defaults to `event`; `wall` is legal but checker-warns (not replayable; wfgen does not pair)
- **Shutdown / EOS does not synthesize `resolved`**; unrecovered episodes are dropped

## Global level `__wfu_severity_level`

| Tier name | level |
|-----------|-------|
| `info` | 0 |
| `warning` | 1 |
| `critical` | 2 |

Comparable across rules; usable in `yield` as `@__wfu_severity_level`.

## Lifecycle / tier fields (alert contract)

Field names follow engine constants (note the `_time` suffix):

With `resolve` declared:

| Field | Type | Description |
|-------|------|-------------|
| `__wfu_status` | chars | `firing` / `resolved` |
| `__wfu_episode_id` | chars | 16-digit hex; shared by firing and resolved |
| `__wfu_episode_start_time` | chars | ISO UTC; on firing and resolved |
| `__wfu_episode_end_time` | chars | **`resolved` only** |

With `severity` configured, also:

| Field | Description |
|-------|-------------|
| `__wfu_severity` | Tier name on this record; if the current hit has no tier but the episode previously reached one, reuse the highest; otherwise omit |
| `__wfu_severity_level` | Global level 0/1/2; written when this record carries a current or retained tier |
| `__wfu_alert_event` | `fire` / `escalate` / `resolve`; written when this record carries a tier |
| `__wfu_alert_value` | Metric reading that decided the tier — not `score(...)`; episode retains the reading at highest-tier entry |
| `__wfu_prev_severity` | On `escalate` when a prior tier existed; may be absent on first entry from no tier |

When `limits.max_instances` rejects a new episode, firing may still emit without creating episode tracking — no `__wfu_status`, episode ID / start time, and no matching `resolved`. See `alert.episodes_dropped_total`.

Other common meta fields: `__wfu_origin` (`event` / `close:*`), `__wfu_close_reason`, `__wfu_fired_at`, `__wfu_emit_time`, `__wfu_summary`.  
`__wfu_origin == "close:*"` is **not** recovery; recovery is `__wfu_status == "resolved"`.

`yield` may reference `@__wfu_severity`, `@__wfu_alert_value`, etc.  
**All `@` / `@__wfu_*` may appear only in `yield`**; using them in score / entity / `let` / `where` is a compile error.

**Parse priority (0.16.1)**: actual side prefers `__wfu_*`; same-named `status` / `severity` from rule `yield` **do not** override lifecycle fields.

## wfgen pairing (0.16.0)

- expected (`OracleAlert`) may carry `status` / `severity` / `severity_level` / `prev_severity` / `alert_event` / `alert_value` / `episode_id`
- actual is parsed from the matching `__wfu_*`
- `wfgen verify`: pairs only when expected has a value; missing fields on old expected are skipped

Lifecycle example order: `warning` firing → `critical` escalate → `resolved`.
