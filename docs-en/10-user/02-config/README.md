# Configuration Guide

This guide covers **how to write project and runtime configuration**: `wparse.toml`, sources/sinks routes, `wpgen`, logging, semantic dictionary, KnowDB, and secure variables.

Split with [Connectors](../05-connectors/index.md):

- **This directory**: how to declare `connect`, overridable params, route / sink_group, and variable references in a project
- **Connectors directory**: parameters, defaults, and examples for a given `type` (e.g. `mysql`, `kafka`)

## Recommended reading order

Same as the sidebar:

1. [Wparse runtime configuration (`wparse.toml`)](01-wparse.md)
2. [Sources configuration](02-sources.md) · [Sink configuration](03-sinks.md)
3. [Wpgen configuration](04-wpgen.md)
4. [Logging configuration](05-logging.md)
5. As needed: [Semantic dictionary](06-semantic_dict.md) · [KnowDB](07-knowdb_config.md)
6. [Secure variables and environment variables](08-variables_and_sec_key.md)

## Related

- Source/Sink type parameters: [Connectors](../05-connectors/index.md)
- CLI: [wparse runtime](../01-cli/cli/runtime.md)

## Tips

- Initialize with `wproj init --work-root . --mode full`; KnowDB skeleton with `wproj model knowdb init`
- After config changes, run `wproj check`; after pipeline changes, use `wparse batch` to compare output
- Keep passwords and tokens in `sec_key.toml` or external variables — do not put secrets in routes or connectors
