# starts_with Function Guide

## Overview

`starts_with` is a WPL pipe function that checks whether a string field starts with a given prefix.

## Syntax

```wpl
(chars:name | starts_with('prefix'))
```

## Parameters

- `prefix`: string prefix to check

## Behavior

- The pipe must be on a field inside a group: `(chars:name | starts_with('prefix'))`. Do not write a rule-leading `|starts_with(...)|`
- If the field is a string and starts with the prefix: success; the field keeps its value
- If the field is not a string or the prefix does not match, the field is marked `ignore`; `starts_with` still returns success, so this step alone does not fail the rule
- Prefix matching is case-sensitive
- Empty prefix `''` matches any string
- To turn a mismatch into a rule failure, follow with a pipe that fails on non-strings, such as `regex_match` / `chars_has`. `starts_with` alone will not make `alt` take the next branch, because the first branch already succeeded
- Literals containing `//` (for example `https://`) can sit mid-line: `CommentParser` only treats `//` / `/*` as comments after leading whitespace at **line start**. Same-line `starts_with('https://')` is usually fine; if you break a `//`-containing literal onto a new line that starts with `//`, the rest is stripped as a comment. Details: [Language reference · Comments](../07-language-reference.md#comments)

## Examples

### Example 1: Filter HTTPS scheme

```wpl
rule https_filter {
    (chars:scheme | starts_with('https://'))
}
```

**Input:** `https://`  
**Output:** success; `scheme` remains `https://`

**Input:** `http://`  
**Output:** `scheme` becomes ignore; the rule still succeeds

### Example 2: Filter API path

```wpl
rule api_filter {
    (chars:path | starts_with('/api/'))
}
```

**Input:** `/api/users` → success; `path` kept  
**Input:** `/home/users` → `path` ignored; rule still succeeds

### Example 3: Check log level

```wpl
rule error_log {
    (chars:log_level | starts_with('ERROR')),
    (chars:message)
}
```

`starts_with` only checks the already-extracted `log_level`. On mismatch that field becomes ignore; `message` still parses and the rule succeeds.

### Example 4: Fail the rule on mismatch

Follow with a pipe that fails on non-strings. After `starts_with` turns the field into ignore, the next step fails and so does the rule. `chars_has` only accepts bare identifiers; for values with `://` use `regex_match`:

```wpl
rule require_https {
    (chars:scheme | starts_with('https://') | regex_match('^https://'))
}
```

**Input:** `https://` → success  
**Input:** `http://` → `starts_with` ignores the field, then `regex_match` fails, rule fails

### Example 5: Do not use it for alt branches

`alt` stops at the first successful branch. `starts_with` still succeeds on mismatch, so this never takes the second branch:

```wpl
alt(
    chars:scheme | starts_with('https://'),
    chars:scheme | starts_with('wss://')
)
```

The first branch always succeeds. When a prefix is required, use example 4’s failing follow-up pipe.

## Compared with regex_match

| Trait | starts_with | regex_match |
|------|------------|-------------|
| Performance | Faster (string prefix) | Slower (regex compile/match) |
| Capability | Prefix only | Mid/end patterns too |
| Difficulty | Simple | Needs regex knowledge |
| Failure | Field → ignore; function succeeds | Parse failure |

**Prefer starts_with when:**

- You only need a prefix check
- Performance matters
- Simple cases
- On mismatch you only want to drop the field and keep the rule successful

**Prefer regex_match when:**

- You need complex patterns
- You need mid/end content
- You need matches beyond a prefix. `regex_match` only tests a hit; it does not write capture groups back to the field

## Notes

1. **Case-sensitive**: `starts_with('HTTP')` does not match `http`
2. **Exact prefix**: no wildcards
3. **Non-string**: marked `ignore`; function still succeeds
4. **Follow-on pipes**: ignore is not a string; later `regex_match` / `chars_has` fail and then the rule fails (`chars_has` args must be bare identifiers, not `https://`)
5. **Literals with `//`**: mid-line on the same line is usually safe; avoid breaking `https://...` onto a new line that starts with `//`. See [Language reference · Comments](../07-language-reference.md#comments)

## Implementation

- AST: `src/ast/processor/function.rs`
- Eval: `src/eval/builtins/pipe_fun.rs`
- Parser: `src/parser/wpl_fun.rs`
- Tests: `src/eval/builtins/pipe_fun.rs` (tests module)

## Related

- `regex_match(pattern)`: regex match
- `chars_has(value)`: exact string equality
- `chars_in([values...])`: membership in a list
- `chars_replace(target, replacement)`: substring replace
