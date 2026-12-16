# WPL Language Basics

This document introduces the basic elements and common patterns of the WPL rule language in `wp-lang`, aligned with the current parsing implementation.

WPL is used to define **rules**. Each rule consists of one or more **groups**, and each group contains several **field** extraction items.

Tip: For the full formal grammar, see [WPL Grammar (EBNF)](./09-grammar-reference.md).

## Minimal Example

```wpl
package net {
  rule nginx_access {
    (
      digit:status,
      time_3339:recv_time,
      ip:client_ip,
      http/request,
      http/agent"
    )
  }
}
```

## Basic Structure


![](../../images/wpl-struct.png)

- **package**: The package name is the scope; one package contains multiple rules.
- **rule**: The rule name may include path separators (`/a/b`).
- **expression (Express)**: May include a preprocessing pipeline and one or more groups.

```text
IjE5Mi4xNjguMS4xMCAxMC4wLjAuMjAgMjAyNC0wNi0wMSAxMjowMDowMCAtIC0gLSAtIC0gW0dFVCAvYXBpL3YxL3VzZXJzIEhUVFAvMS4xXSBcIk1vemlsbGEvNS4wIChYMTE7IExpbnV4IHg4Nl82NClcIiI=
```

Text that enters the group after Base64 decode processing:

```text
192.168.1.10 10.0.0.20 2024-06-01 12:00:00 - - - - - [GET /api/v1/users HTTP/1.1] "Mozilla/5.0 (X11; Linux x86_64)"
```

```wpl
package demo {
  // Optional: tags / copy-raw annotations can appear on package or rule; they are merged at compile time
  #[tag(sys:"ids"), copy_raw(name:"raw_payload")]
  rule /service/http {
    // Preprocessing (optional). Trailing // on a line is not stripped; put comments on their own line
    |decode/base64|unquote/unescape|
    (
      // Basic fields
      ip:src_ip,
      ip:dst_ip,
      time:occur_time,
      // Consecutive placeholder fields (skip the next 5 consecutive data fields)
      5*_,
      // Range delimiters <beg,end>
      http/request<[,]>,
      http/agent"
    )
  }
}
```

## Groups

- Form: `(<fields>)[N][SEP]`
- Metadata (optional): `alt | opt | some_of | seq | not`
- Group-level `[N]` is written to the `length` metadata of every field in the group. It is not the maximum length for `digit`/`chars`; for `json` / `proto_text`, when no depth is specified otherwise, it is used as the maximum nesting depth (default 128).
- Separator `SEP` is written as per-character backslash escapes: e.g. `\,` means `,`, `\!\|` means `!|`.

Example (`seq` can be omitted; it is the same as bare `(...)`):

```wpl
seq(ip:sip,2*_,time:recv_time<[,]>,http/request:req",http/status:status,digit:bytes,chars:referer",http/agent:ua",chars:xff")
```

Matching log line:

```text
192.168.1.2 - - [06/Aug/2019:12:12:19 +0800] "GET /nginx-logo.png HTTP/1.1" 200 368 "http://example.com/" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5)" "10.0.0.1"
```

`2*_` discards the two `-` in the middle; `time... <[,]>` consumes the time inside brackets; fields with `"` extract request / referer / ua / xff by quotes.

Trailing comma rules (both are allowed):

- The group field list may have a trailing comma.
- Subfield lists may have a trailing comma.

```wpl
// OK: groups allow trailing commas
rule ok_group { (ip, digit,) }
```

```text
192.168.1.1 8080
```

```wpl
// OK: subfields allow trailing commas
rule ok_subfields { (kvarr(ip@src, digit@port,)) }
```

```text
src=192.168.1.1,port=8080
```

## Group Metadata Semantics (alt/opt/some_of/seq/not)

- **seq** (default): Match each field in declaration order; any field failure fails the whole group. Consecutive fields (e.g. `3*ip`) are attempted repeatedly at that position until the count is exhausted or matching fails. Bare `(...)` is equivalent to `seq(...)`.
- **alt** (choose one): Try each field in the group in order; stop when one succeeds; if all fail, the group fails. Often used for tolerant “same position, different types” matching, e.g. `alt(ip,digit)`.
- **some_of** (as many as possible): At the current position, repeatedly try to match “any one field”, consuming at most one field per loop iteration; stop when all fields fail in one iteration (then stop without error). Often used to scan scattered repeats of key-value pairs, fragments, etc.
- **opt** (optional): Try only the first field in the group, one chance; failure does not error, parsing continues with later groups. Prefer a single field inside `opt(...)`; extra fields are ignored.
- **not** (negative assertion): The group succeeds when the inner field does *not* match. For lookahead that does not consume input, prefer `not(peek_symbol(...))`. See [functions/groups.md](./functions/groups.md).

Examples:

```wpl
// seq: all must match in order
rule g_seq { (ip, time_3339) }

// alt: choose one
rule g_alt { alt(ip, digit) }

// some_of: match as many as possible (at most one consumed per round)
rule g_some_of { some_of(ip, digit) }

// opt: optional (prefer a single field)
rule g_opt { opt(ip) }

// not: negative assertion (succeeds when inner does not match; use non-consuming peek_symbol for lookahead)
rule g_not { not(peek_symbol(ERROR)), (chars:msg) }
```

Notes:

- Group-level `[N]` is copied to each field’s `length`. Meaning is the same as field-level `[N]`: stored as metadata; `json` / `proto_text` use it as maximum nesting depth. Group-level separator is recorded on the group as that group’s separator.
- Exact behavior of `some_of` and `alt` when nested inside composite types such as `kv`/`json` depends on the protocol parser implementation; common uses are matching “one of candidate values” or “as many candidates as possible” inside key-value pairs.

## Fields

General form (optional parts in order):

```text
[N*] DataType [ (symbol content) ] [ (subfield list) ] [:name] [ [len] ] [ format ] [ separator ] { | pipe }
```

- **Repeat count**: `*ip` or `3*ip` means consecutive matches of the same field (count before the type). `_` is the ignore type; `2*_` means ignore 2 consecutive fields.
- **Data types**: Resolved via `wpl_meta_from_name` to `wp_model_core::model::DataType`. WPL keyword `digit` maps to `DataType::Int`; other names go through `DataType::from`. Examples: `digit` / `time_3339` / `ip` / `kv` / `json` / `http/request`.
- **symbol content**: Only `symbol` / `peek_symbol` may include it, e.g. `symbol(boy)`.
- **Subfields**: For composite types such as `kv` / `json` / `array` / `obj`, e.g. `(digit@message_type, time@access_time)`.
- **Naming**: `:name` sets the target field name after extraction. Names allow letters, digits, `_`, `.`, `-`; `/` is not allowed (`chars:http/referer` is invalid; use `chars:http_referer`).
- **`[N]`**: Written to field metadata `length`. Not used as max length when parsing `digit`/`chars`. `json` and `proto_text` use it as maximum nesting depth (default 128 if omitted). For sample generation, `chars` treats it as generated length.
- **Format**:
  - Range delimiters: `<beg,end>`, e.g. `<[,]>` means bracket-delimited, not comma-separated.
  - Quotes: `"` (equivalent to both ends being `"`).
- **Separators**: Backslash escapes. `\,` is comma, `\s` is one space, `\S` is whitespace (space or tab). `_` is not a separator.
- **Field-level pipes**: `| f_has(name)`, `| has()`, or `| (time,ip)` (a nested group may be used as a pipe).

Example:

```wpl
(
  ip:sip,               // named field
  2*_,                  // ignore 2 consecutive fields
  time<[,]>,            // bracket-delimited
  http/request",
  digit\,               // ends at comma; [N] does not truncate integers
  json(chars@key)[3] | f_has(src)  // [3] is max JSON nesting depth; f_has checks fields
)
```

### Subfields

- Form: `( <sub_field> [, <sub_field>]* )`
- Subfields follow the same rules as fields, plus `opt(DataType)` to mark optional subfields.
- Subfield keys: default key is `*` (wildcard); use `@ref/path` explicitly for the key.

Example:

```wpl
kv(
  time@access_time,
  ip@sip,
  opt(digit)@dns_type
)
```

## Preprocessing Pipeline (Expression Level)

Written at the start of the expression: `|decode/base64|unquote/unescape|`. Unlike field-level `| ...` pipes, preprocessing applies to the full raw input of the rule.

### Purpose and Execution Timing

- **Scope**: Before fields are parsed, apply one or more sequential transforms to the whole input line; the transformed text then enters group/field parsing.
- **Order**: Left to right; each step’s output is the next step’s input.
- **Failures**: Any step failure errors; unknown step names error at assembly with `UnSupport(<name>)`.

### Syntax and Available Steps

- **Syntax**: `'|' ws? preproc_step { ws? '|' ws? preproc_step } ws? '|'` (must end with `|`, whitespace allowed).
- **preproc_step** supports two kinds:
  1. **Built-in steps**: Same as legacy syntax; token must satisfy `take_key` (letters, digits, `_`, `/`, `-`, `.`, etc.).
  2. **Custom extensions**: Written as `plg_pipe/<name>`; the parser looks up the implementation in the preprocessing registry by name.
- **Built-in steps** (implemented in `eval/builtins`; you can also attach `plg_pipe/<name>`):
  - `decode/base64`: Base64-decode the whole line; failure errors.
  - `decode/hex`: Decode hex text (e.g. `48656c6c6f` → `Hello`).
  - `unquote/unescape`: Remove all `"`, and keep the single byte after `\` as the escape result.
  - `strip/bom`: Strip BOM from the data (UTF-8/16/32, any position); returns unchanged if no BOM.
  - `json_like`: After leading whitespace and BOM removal, pass through if input starts with `{` and contains both `:` and `"`, or starts with `[` and contains `,`, `]`, or `{`; otherwise return NotMatch. Does not rewrite input.
- **Custom `plg_pipe/<name>`**: Register via `wp_lang::register_wpl_pipe!("NAME", builder)`; `builder` returns a processor implementing `PipeProcessor`.

### Examples

```wpl
// 1) Base64 first, then unquote (example step name zip is illustrative only, not built-in)
rule r1 {
  |decode/base64|unquote/unescape|
  (json(chars@payload))
}

// 2) Hex decode only
rule r2 {
  |decode/hex|
  (chars:raw)
}

// 3) strip/bom: parse after removing BOM (input may be UTF-8 BOM + 1.2.3.4)
rule r3 {
  |strip/bom|
  (ip:v)
}

// 4) json_like: proceed only if input looks like JSON; otherwise NotMatch (no rewrite)
rule r4 {
  |json_like|
  (json(digit@a))
}
// Input {"a":1} → a=1; input hello world → NotMatch
```

### FAQ and Tips

- Preprocessing step names must end with `|`; otherwise a syntax error is raised (strict check in the implementation).
- Only `plg_pipe/<name>` can mount external extensions; the registration macro is `wp_lang::register_wpl_pipe!` (`#[macro_export]`, invoked at compile time).
- Preprocessing affects the **whole line** only, not individual field substrings; use field-level `| fun(...)` pipes for per-field transforms.

## Field-Level Functions (Pipes)

- **Current field**: `has()`, `chars_has`, `chars_not_has`, `chars_in`, `digit_has`, `digit_in`, `digit_range(begin, end)`, `ip_in`, `regex_match`, `starts_with`, `chars_replace`, `json_unescape`, `base64_decode`, `take`, `last`
- **Named field (`f_`)**: `f_has(name)`, `f_chars_has`, `f_chars_not_has`, `f_chars_in`, `f_digit_has`, `f_digit_in`, `f_ip_in`
- **Wrapper**: `not(inner)`

Example:

```wpl
(json(chars@name, chars@code) | f_chars_not_has(code, missing))
```

## Annotations

May be placed before `package` or `rule`; merged into the rule at compile time:

```wpl
#[tag(t1:"id",t2:"sn"), copy_raw(name:"raw")]
package test {
  #[tag(t3:"sub")]
  rule x { (digit,time) }
}
```

Annotation values support general quoted strings (may include spaces, CJK text, and escapes):

```wpl
#[tag(desc:"中文 标记", note:"say \"hi\"")]
package demo { rule x { (digit) } }
```

Raw strings reduce escaping (backslash escapes are not processed):

```wpl
#[tag(path:r#"C:\\Program Files\\App"#, note:r#"a\b\c \"quote\""#)]
package demo { rule x { (digit) } }
```

## Plugins

Custom preprocessing goes in the rule-level pipeline; both forms parse to `plg_pipe/<name>`:

```wpl
rule test_plugin {
  |plg_pipe/dayu|
  (json(_@_origin,_@payload/packet_data))
}

rule test_plugin_paren {
  |plg_pipe(dayu)|
  (json(_@_origin,_@payload/packet_data))
}
```

## Common Data Types (Selected)

- **Basic**: `bool` `chars` `digit` `float` `_` `sn`
- **Time**: `time` `time_iso` `time_3339` `time_2822` `time_timestamp`
- **Network**: `ip` `ip_net` `port`
- **Text / protocol**: `hex` `base64` `kv` `kvarr` `kvarr_raw` `json` `exact_json` `xml` `http/request` `http/status` `http/agent` `http/method`
- **Structure**: `obj` `array[/subtype]` `symbol` `peek_symbol`

`domain`, `email`, `url`, `id_card`, `mobile_phone`, and `bigint` are accepted by `DataType::from`, but `ParserFactory::create_simple` has no matching branch, so rule factory loading fails today. `port` uses the integer parser and does not validate 1–65535. `sn` matches `[A-Za-z0-9-]+` and does not auto-generate serial numbers at parse time. `time_timestamp` (aliases `time/timestamp`, `time/epoch`) tries 16-digit microseconds, then 13-digit milliseconds, then treats 1–10 digits as seconds; 11–12 digits fail.

For more productions, see [WPL Grammar (EBNF)](./09-grammar-reference.md).

## Array Type

- **Syntax**: `array[/subtype]` (e.g. `array/digit`, `array/chars`, `array/array/digit`); default subtype is `auto` if omitted.
- **Purpose**: Parse bracket array text (e.g. `[1,2,3]`), expand elements into separate fields with paths `<name>/[index]`.
- **Element rules**:
  - Separator: comma `,`; trailing comma allowed (`[1,2,3,]` is valid).
  - End: closing `]`; empty array `[]` supported.
  - String elements are quoted; commas inside quotes are not split (quote-aware parsing).
- **Examples**:

  ```wpl
  rule arr { (array/digit:nums) }
  // "[1,2,3,]" -> nums/[0]=1, nums/[1]=2, nums/[2]=3

  rule arr2 { (array/chars:items) }
  // "[\"hello\", \"_F]fe\", \"!@#$*&^\\\"123\"]" -> items/[0]="hello", items/[1]="_F]fe", items/[2]="!@#$*&^\"123"
  ```

## KV Types

### KvArr Type (Key-Value Array)

- **Syntax**: `kvarr(subfield1, subfield2, ...)`
- **Purpose**: Parse `key=value` or `key:value` key-value arrays, with comma or space separation.
- **Supported formats**:
  - Comma-separated: `a="foo", b=bar, c=123`
  - Space-separated: `a="foo" b=bar c=123`
  - Mixed: `a="foo", b=bar c=123`
  - Key/value separators: `=` or `:` (e.g. `a=1` or `a:1`)
- **Value types**:
  - Strings: quoted or unquoted (`"value"` or `value`)
  - Numbers: integers and floats (`123` or `1.25`)
  - Booleans: `true` or `false` (case-insensitive)
  - Auto inference from value shape
- **Duplicate keys**:
  - Repeated keys get array indices automatically.
  - Example: `tag=alpha tag=beta tag=gamma` → `tag[0]="alpha"`, `tag[1]="beta"`, `tag[2]="gamma"`
- **Subfield configuration**:
  - Types and name mappings in parentheses
  - Meta fields (`_@name`) to ignore specific keys
  - Nested parsers via subfield configuration
- **Examples**:

  ```wpl
  // Basic usage
  rule parse_kvarr { (kvarr(ip@sip, digit@cnt)) }
  // Input: "sip=192.168.1.1, cnt=42"
  // Output: sip=192.168.1.1 (ip), cnt=42 (digit)

  // Space-separated
  rule parse_whitespace { (kvarr(chars@a, chars@b, digit@c)) }
  // Input: "a=\"foo\" b=bar c=1"
  // Output: a="foo", b="bar", c=1

  // Duplicate keys with indices
  rule parse_repeated { (kvarr(chars@tag)) }
  // Input: "tag=alpha tag=beta tag=gamma"
  // Output: tag[0]="alpha", tag[1]="beta", tag[2]="gamma"

  // Type inference
  rule parse_types { (kvarr(bool@flag, float@ratio, chars@raw)) }
  // Input: "flag=true ratio=1.25 raw=value"
  // Output: flag=true (bool), ratio=1.25 (float), raw="value" (chars)

  // Ignore meta field
  rule parse_with_meta { (kvarr(_@note, digit@count)) }
  // Input: "note=something count=7"
  // Output: note (ignored), count=7
  ```

### KvArr Raw Type (Fast Key-Value Array)

- **Syntax**: `kvarr_raw(subfield1, subfield2, ...)`
- **Purpose**: Parse `key=value` or `key:value` arrays; by default no auto type inference—all values not explicitly declared are emitted as `chars`.
- **Performance**: Suited to logs with many KV fields (e.g. firewall logs). `kvarr_raw|` has a fast path for single-character literal separators.
- **vs `kvarr`**:
  - `kvarr` infers `123` as `digit`, `true` as `bool`, `1.25` as `float` by default.
  - `kvarr_raw` keeps everything as strings unless a subfield declares the key type.
  - `kvarr_raw` uses the first `=` or `:` as key/value separator; further `:` inside the value stay in the string.
- **Examples**:

  ```wpl
  rule raw_all_chars { (kvarr_raw\,) }
  // Input: x="a", b = 123, c = good
  // Output: x="a" (chars), b="123" (chars), c="good" (chars)

  rule raw_with_explicit_type { (kvarr_raw(digit@b)\,) }
  // Input: x="a", b = 123, c = good
  // Output: x="a" (chars), b=123 (digit), c="good" (chars)
  ```

# Separator Priority and Merging (sep)

- **Sources and syntax**:
  - Field-level: backslash escapes at the end of a field, e.g. `digit\,`, `chars\!\|` (priority 3, override).
  - Group-level: after the group’s closing `)`, e.g. `(ip, digit)\,` (priority 2, default).
  - Inherited upstream: from outer context (kv/json/array/pipes, etc.) or default space (priority 1, inherited).
- **Merge rules (combo)**:
  - Field (3) overrides group (2) overrides upstream (1); otherwise inherit upstream.
  - Special values: `\s` is space; `\0` or `0` reads to end of line.
  - Printing: sep markers print as backslash escapes by default; some “inferred sep” values are not re-printed in formatted output (implementation “inference”).
- **Examples**:

```wpl
// 1) Group separator applies inside the group:
rule g1 { (chars:a, chars:b)\| }
// Input: "foo|bar"  => a = foo, b = bar

// 2) Field separator beats group separator:
rule g2 { (chars:a, chars:b\|)\, }
// Input: "x,y|z" => a = x (group sep ,), b = y (field sep |)

// 3) Read to end of line (\0):
rule g3 { (kv, chars\0) }
// Second field captures to EOL; common for a trailing field absorbing remainder
```