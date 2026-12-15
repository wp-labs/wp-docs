# WPL Rule Language

WPL (Warp Parse Language) is Warp Parse’s declarative log-parsing language. Describe log shape with types and structure; the engine matches and converts.

## Boundaries with config and OML

| Layer | What you write | Entry |
|-------|----------------|-------|
| **TOML** | Source / Sink, global and service settings | [Configuration](../02-config/index.md) |
| **WPL** | How to extract fields from raw bytes | This chapter |
| **OML** | How to rewrite, project, and send downstream | [OML](../04-oml/index.md) |

Connectors only describe where data comes from and goes; **parse semantics are WPL, transform semantics are OML**.

## Document map

| Document | Purpose |
|----------|---------|
| [Quick start](./01-quickstart.md) | First runnable rule |
| [Language basics](./02-wpl_basics.md) | Fields, types, naming |
| [Core concepts](./03-core-concepts.md) | Matching, naming, composition |
| [Parsing examples](./04-wpl_example.md) | Common format samples |
| [Practical guide](./05-practical-guide.md) | Real formats and troubleshooting |
| [Pipe functions](./06-wpl_pipe_functions.md) | Preprocess pipes |
| [Language reference](./07-language-reference.md) | Full syntax and semantics |
| [Functions reference](./08-functions-reference.md) | Built-in function overview |
| [Grammar reference](./09-grammar-reference.md) | Grammar cheat sheet |
| [Complete types example](./10-complete-types-example.md) | Multi-type runnable sample |
| [Separator pattern](./11-sep-pattern.md) | Sep Pattern |
| [Field functions](./functions/index.md) | Field-level function topics |
| [Rule checker](./12-checker-guide.md) | Validate WPL against samples |


## Rule checking

Offline-check a rule with **`wpadm rule parse`** (same wp-lang as your wparse build). Place `parse.wpl` and `sample.dat` under `models/wpl/<name>/` in the work root, then run `wpadm rule parse`.

## Quick examples

### Nginx access log

```wpl
package nginx {
  rule access_log {
    (
      ip:client_ip,
      2*_,
      time/clf:time<[,]>,
      http/request:request",
      digit:status,
      digit:bytes
    )
  }
}
```

### JSON API response

```wpl
package api {
  rule response {
    (json(
      chars@user,
      digit@code,
      chars@message
    ))
  }
}
```

More examples: [Quick start](./01-quickstart.md) and [Practical guide](./05-practical-guide.md).

## Version

Docs target **wp-lang ~0.10** / **wpadm·wparse 0.42**. Prefer [Language reference](./07-language-reference.md) and [Field functions](./functions/index.md) for details.
