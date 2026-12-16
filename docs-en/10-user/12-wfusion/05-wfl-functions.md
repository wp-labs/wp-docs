# WFL Functions Reference

Aligned with wp-reactor **v2.17.1** as locked by current warp-fusion. Unknown function names evaluate to null. Runtime thresholds may call `external(...)` via rule-level `let`; constraints are in warp-fusion repo `docs/useage/rules.md` (“runtime thresholds”). `to_float` is only a conversion allowed in dynamic-threshold expressions — not a general WFL function.  
**Positions**: `expr` = yield/score/entity/let/where/guard etc.; `instance` = instance-collection context only; `pipe` = match step `| measure`; `stats` = stats measure syntax.

Match-pipe `count`/`sum`/`avg`/`min`/`max`/`distinct`: see [04-wfl-syntax.md](./04-wfl-syntax.md). The “pipe” column below is for contrast only.

## Aggregates / windows

| Name | Signature | Meaning | Position |
|------|-----------|---------|----------|
| `count` | `count(alias)` one collection alias | event/measure count | instance call; pipe: `\| count` |
| `sum` / `avg` | `sum\|avg(alias.field)` | sum / mean | instance; same names in pipe |
| `min` / `max` | `min\|max(alias.field)` | extrema | instance; same names in pipe |
| `distinct` | — | dedupe then count | **pipe only**: `field \| distinct \| count` |
| `collect_set` / `collect_list` | `(alias.field)` | deduped set / ordered list | instance |
| `first` / `last` | `(alias.field)` | first/last in series | **instance only**; in guard / `on each` / `events &&` → compile error |
| `stddev` | `(alias.field)` | population stddev; &lt; 2 values → 0 | instance |
| `percentile` | `(alias.field, p)` | percentile; `p` must be a numeric literal in closed `0.0..=100.0` | instance |
| `stat.count` | `stat.count(window_event(a)\|match_event(l)\|match_distinct(l))` | selector count | instance yield/score |
| `stat.value` | `stat.value(trigger(l)\|final(l))` | step measure value | instance yield/score |
| `window.has` | `w.has(field[, "name"])` | whether window holds value | bind/guard only; bare `has()` fails compile |
| `baseline` | `(num, seconds [, "mean"\|"ewma"\|"median"])` | z-score vs rolling baseline and update it; method default `mean` | **step guard only** (`events { … && baseline(...) }` is rejected) |
| `baseline_dev` | `(entity, metric, num)` | shared-baseline z-score; no baseline → null | expr (`on each where` / bind OK) |
| `bucket` / `tier` | stats syntax | time bucket / tier | **stats keys only** |

Stats-only measures (not expression functions): `sumsq`, `distinct_count`, `top(N, field)`, stats-form `last(field)`.

## Strings

| Name | Signature | Meaning |
|------|-----------|---------|
| `contains` / `startswith` / `endswith` | `(text, part)` | substring / prefix / suffix → bool |
| `startswith_any` / `endswith_any` | `(text, part, …)` ≥2 args (text + ≥1 part) | any prefix/suffix hits |
| `substr` | `(text, start [, length])` | Unicode char index; positive start from 1, 0 from first, negative from end |
| `len` | `(text)` | length (implemented as byte length) |
| `lower` / `upper` | `(text)` | case |
| `trim` / `ltrim` / `rtrim` | `(text)` | strip whitespace |
| `replace` | `(text, regex, repl)` | regex replace (pattern must be literal) |
| `replace_plain` | `(text, from, to)` | literal replace |
| `indexof` | `(text, needle)` | 0-based byte index, or -1 |
| `concat` | `(…)` ≥1 | concatenate; any null fails |
| `join` | `(value, …)` | join with no separator; missing fields as empty string |
| `join_by` | `(sep, value, …)` | join with separator; missing fields as empty string |
| `count_char` | `(text, char)` | count occurrences of needle’s first character |
| `fmt` | `(template, …)` | `{}` template |
| `regex_match` | `(chars, pattern)` | pattern literal or literal let |
| `is_blank` | `(text)` | blank string or null/missing → true; non-string → null |
| `null_if_blank` | `(text)` | blank or null/missing → null; otherwise original string |
| `default_if_blank` | `(text, fallback)` | blank or null/missing → string fallback; otherwise original |

## Hash / ID

| Name | Signature | Meaning |
|------|-----------|---------|
| `md5` / `sha1` / `sha256` | `(chars)` | lowercase hex |
| `sha1_n` | `(chars, length)` length ∈ 1..40 | first `length` hex chars of sha1 |
| `hex` | `(chars)` | raw-byte hex (type `hex`) |
| `stable_id` | `(prefix, value, …)` ≥2 | `prefix` + first 16 hex of sha256 |

## Numeric / conversion

| Name | Signature | Meaning |
|------|-----------|---------|
| `to_int` | `(chars\|digit\|float)` | exact integer; `"6.5"` / non-numeric / empty → null |
| `abs` `ceil` `floor` `trunc` `sign` `sqrt` `exp` | `(num)` | unary ops |
| `round` | `(x [, precision])` | round |
| `pow` | `(x, y)` | power |
| `log` | `(x [, base])` | natural or given base |
| `clamp` | `(x, min, max)` | clamp |
| `is_finite` | `(num)` | finite? |

No WFL functions `chars()` / `digit()` / `float()` / `ip()` / `bool()` (those are schema type names or sink-filter literals).

## Time

| Name | Signature | Meaning |
|------|-----------|---------|
| `now` / `now_ms` | `()` | same handler; return value is **epoch milliseconds as float**, not a formatted timestamp |
| `now_s` / `now_us` / `now_ns` | `()` | epoch seconds / microseconds / nanoseconds (numeric) |
| `time_to_s` / `time_to_ms` | `(time\|number)` | to epoch; **engine only** (not in cep table; evaluates to null in guards) |
| `strftime` | `(time [, format])` | format |
| `strptime` | `(text, format)` | parse to time; runtime value as epoch ms |
| `time_diff` | `(t1, t2)` | absolute difference (seconds) |
| `time_bucket` / `bucket_end` | `(time, interval_s)` | floor to Unix-epoch bucket start; `bucket_end` = start + interval; interval must be positive seconds |
| `phase_bucket` | `(time, period_s, bucket_s)` | bucket index by epoch phase; args in seconds, positive, period ≥ bucket; negative epoch → 0 |

## Collections / objects

| Name | Signature | Meaning |
|------|-----------|---------|
| `split` | `(text, sep)` | → chars array |
| `mvcount` | `(array)` | length |
| `mvjoin` | `(array, sep)` | join back to string |
| `mvindex` | `(array, i [, end])` | single index may be negative (from end); range slice includes end; negative bounds from end |
| `mvappend` | `(scalar\|array, …)` | append |
| `mvdedup` / `mvsort` / `mvreverse` | `(array)` | dedupe / sort / reverse |
| `merge` | `(object, …)` | merge objects |
| `coalesce` | `(…)` | first non-null, non-blank-string value |
| `isnull` / `isnotnull` | `(expr)` | null checks |

## Other

| Name | Signature | Meaning |
|------|-----------|---------|
| `cidr_match` | `(ip\|chars, "addr/prefix")` | in CIDR?; subnet must be literal |
| `external` | `(service, arg, …)` | external point lookup; needs service name and at least one arg; checker does not check arity |

Not functions: `score`, `entity`, `yield`, `emit`, `severity`, `resolve`, and the seq keyword `has <alias>` (≠ `window.has`).

## Cheat sheet: string helpers

Place fields inside `yield` parentheses:

```wfl
yield alerts (
    hash8 = sha1_n(@__wfu_id, 8),
    joined = join_by("|", s.tenant_id, "demo", s.target_host),
    parsed_count = to_int(s.count)
)
```
