# User Guide

This directory is the Warp Parse user documentation hub. Read in the layers below (same as the sidebar).

## 1. Getting started

1. [Product Overview](01-cli/overview/product.md)
2. [Getting Started](01-getting-started.md)
3. [WarpParse Core Concepts](00-core-concepts.md)
4. [WarpParse vs Vector](06-warp-parse-vs-vector.md)

## 2. Runtime & configuration

- [CLI Usage Guide](01-cli/index.md)
- [Configuration Guide](02-config/index.md) — how to write project / route / `wparse.toml`
- [Connectors](05-connectors/index.md) — parameters and examples for each Source/Sink **type**

Split of responsibility: declare `connect` and overridable params in configuration, then look up type-specific fields in the connector docs.

## 3. Rule languages

- [WPL Rule Language](03-wpl/index.md) — parse and extract
- [OML Object Model Language](04-oml/index.md) — assemble, enrich, and output
- [WarpFusion and WFL](12-wfusion/index.md) — rule fusion, syntax, and function reference

## 4. Operations & troubleshooting

- [Wp-Monitor](10-monitor/guide.md)
- [FAQ / Troubleshooting](09-faq/troubleshooting.md)
- [User suggestions Q&A](09-faq/user_suggestions_qa.md)
- [wp-skills](11-skills/wp-skills.md)

## 5. Advanced practice

- [WPL learning objectives](07-wpl-learning-objectives.md)
- [Hands-on tutorials (T1–T4)](08-hands-on-tutorials.md)
