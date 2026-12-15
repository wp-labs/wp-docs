# OML Function and Topic Index

This directory contains focused topic pages for OML expressions and specific features. For the authoritative list of functions supported by the current implementation, use [Functions reference](../04-functions-reference.md).

## Expressions and Topics

| Name | Description |
|------|-------------|
| [`calc(...)`](./calc.md) | Explicit numeric expressions with `+ - * / %` and `abs/round/floor/ceil` |
| [`lookup_nocase(...)`](./lookup_nocase.md) | Case-insensitive lookup against a `static object` |
| [`match` conditions](./match_functions.md) | `starts_with`, `iequals_any`, and other `match` condition helpers |
| [`map_to(...)`](./map_to.md) | Constant mapping in pipes |
| [`starts_with(...)`](./starts_with.md) | Prefix filtering in pipes |
| [`extract_main_word`](./extract_main_word.md) | Main-word extraction from text |
| [`extract_subject_object`](./extract_subject_object.md) | Subject-object extraction from text |
| [`static { ... }`](./static_blocks.md) | Static constants, allowed expressions, and restrictions |
| [Privacy pipes](./privacy_pipes.md) | `mask` / `mask_text` / `hash` / `tokenize` / `remove`; secrets from `.warp_parse/sec_key.toml` |

## Current Implementation Boundaries

- built-in functions currently only include `Now::time()`, `Now::date()`, and `Now::hour()`
- top-level built-in expressions include `calc(...)`, `match ... { ... }`, `lookup_nocase(...)`, `fmt(...)`, `object { ... }`, `collect ...`, and `select ... where ... ;`
- the supported pipe function set is the one listed in [Functions reference](../04-functions-reference.md)
- privacy is pipe operators `mask`, `mask_text`, `hash`, `tokenize`, `remove`; see [Privacy pipes](./privacy_pipes.md)
- older doc examples such as `sxf_get(...)` and `query ...` are not part of the current `wp-oml` parser implementation
