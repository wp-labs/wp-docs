# WarpParse Architecture Overview

<!-- Audience: Architects / Developers / Solution designers | Last updated: 2026-03-26 -->

This document describes WarpParse’s overall architecture and answers four questions:

1. What is WarpParse’s core processing path?
2. What roles do configuration, rules, and the runtime play?
3. Which modules implement high-throughput design?
4. Where should engineering attention focus at integration boundaries?

It does not cover WPL/OML syntax in depth. For rule authoring and validation, use the dedicated rule docs and validation workflows.

## In One Sentence

WarpParse is a high-performance runtime built around log ETL:

- **Source/Connector** ingests data.
- **WPL** parses raw logs into structured fields.
- **OML** assembles fields into target objects.
- **Sink/Route** sends results to files, databases, messaging systems, or search engines.
- **KnowDB / Rescue / Monitor** provide enrichment, disaster recovery, and observability.

## Capability Summary

From technology choices and system behavior, WarpParse boils down to five points:

1. **Rust-based**: High performance, memory safety, and controlled concurrency.
2. **Fully asynchronous I/O**: Async runtime, batching, and backpressure scheduling to use CPU and I/O effectively.
3. **Native DSL stack**: WPL and OML separate parsing and assembly from generic scripting.
4. **Interface-based Source/Sink extension**: Unified factories and runtime traits extend ingest and egress.
5. **Interface-based knowledge enrichment**: KnowDB query facade and Provider implementations support runtime enrichment.

## Layered Architecture

```mermaid
flowchart LR
    A[External sources<br/>file / tcp / syslog / kafka] --> B[Source Connector]
    B --> C[ActPicker / Collector]
    C --> D[ActParser]
    D --> E[WPL Parser]
    E --> F[OML Transformer]
    F --> G[Sink Runtime / Router]
    G --> H[file / DB / ES / Kafka / HTTP]

    I[KnowDB] -. enrichment queries .-> F
    J[Monitor / Stat] -. metrics .-> C
    J -. metrics .-> D
    J -. metrics .-> G
    K[Rescue] -. failure replay .-> G
```

At runtime, the main path is:

`Source -> Collector(Picker) -> Parser -> WPL -> OML -> Sink`

From an engineering view, configuration and models split into three layers:

- `conf/`: Main runtime configuration, e.g. `wparse.toml`
- `connectors/`: Connector templates with default parameters for a source/sink type
- `models/` + `topology/`: Rules, knowledge bases, routing, and instantiated configuration

## Project Layout and Responsibilities

A typical project layout:

```text
work-root/
├── conf/
│   ├── wparse.toml
│   └── wpgen.toml
├── connectors/
│   ├── source.d/
│   └── sink.d/
├── models/
│   ├── wpl/
│   ├── oml/
│   └── knowledge/
├── topology/
│   ├── sources/
│   └── sinks/
└── data/
    ├── in_dat/
    ├── out_dat/
    ├── logs/
    └── rescue/
```

Think of these directories as four layers:

1. `conf/` defines how the process runs.
2. `connectors/` defines how to connect to a class of system.
3. `models/` defines how to parse, transform, and enrich data.
4. `topology/` defines which sources and sinks are enabled and how routing works.

Benefits of this split:

- Connection parameters are reusable; you do not repeat them on every pipeline.
- Rule models are separate from ingest topology, which helps team collaboration.
- Whitelist-based overrides reduce accidental changes to connector defaults.

## Main Data Flow

### 1. Source and Connector

Sources bring external data into WarpParse. Common inputs in current documentation include:

- `file`
- `tcp`
- `syslog`
- `kafka` (availability depends on current implementation and features)

WarpParse uses a two-stage **connector definition** + **instance configuration** model:

- `connectors/source.d/*.toml`: Connector templates
- `topology/sources/wpsrc.toml`: Concrete source instances

Instances may only override parameters in the connector’s `allow_override` whitelist. That preserves flexibility while preventing instance layers from changing low-level protocol settings arbitrarily.

### 2. Collector / Picker

Data read from a source does not go straight to the parser; it enters the collection and scheduling layer first.

The core component is `ActPicker`:

- Manages the `pending` buffer queue
- Decides how much data to send downstream each round
- Uses watermarks to decide whether to keep pulling from the source
- Applies round-based backoff when downstream blocks, avoiding CPU spin

Design principles:

- Prefer sending buffered data before deciding whether to pull more
- Use fixed burst size, watermarks, and round backoff—not complex timing on the hot path
- Let backpressure propagate naturally through bounded queues

High throughput is not “pull without limit”; it is **controlled pull + explainable scheduling**.

### 3. SourceEvent and Preprocessing Offload

The newer runtime keeps Source responsibilities minimal:

- Source only frames data and attaches minimal tags and upstream IP metadata
- Protocol-level preprocessing is no longer stacked on the `recv` hot path
- Preprocessing hangs off `SourceEvent.preproc` and runs in parse workers

Effects:

- Syslog header normalize/strip/tag injection no longer blocks a single ingest thread
- Preprocessing scales with parse worker parallelism
- Source does “ingest”; Parser does “digest”

This boundary is central to the WarpParse runtime design.

## Parse and Transform Layer

### 1. WPL: Parsing

WPL extracts fields from raw logs; it is the parsing rule language.

It addresses:

- Text field extraction
- JSON/KV/arrays and other structured content
- IP, time, port, HTTP, and similar type recognition
- Preprocessing and field-level pipes
- Optional, alternation, and repeated-scan matching

WPL output is not the final object; it is **structured intermediate results plus the matched rule identifier**.

### 2. OML: Object Modeling

OML follows WPL; it is the object assembly and transformation language.

It handles:

- Field rename and reshape
- Conditionals and type conversion
- Construction of objects, arrays, and output shapes
- Numeric computation
- Enrichment via SQL/KnowDB

At runtime, a WPL rule is matched first; OML is then selected via `rule = /package/rule`.

In short:

- WPL: **what to extract from where**
- OML: **what shape to deliver**

### 3. KnowDB: Enrichment

KnowDB provides query capability to OML and other components, for example:

- Geo, asset, and organization mapping
- Static lookup tables
- Lightweight runtime SQL enrichment

In current design docs, KnowDB keeps an “authoritative store” shape and offers two modes by data size:

- Small data, low latency: thread-cloned in-memory snapshot
- Medium/large data, memory-sensitive: WAL + read-only connection pool

KnowDB is not an OLTP database; it is a **read-only knowledge snapshot for runtime**.

## Output and Routing

### 1. Sink Connector

Sinks send results to target systems, including:

- file
- syslog
- tcp
- arrow-ipc
- kafka
- mysql / postgresql
- doris / clickhouse
- elasticsearch
- http

Like sources, sinks use two layers:

- `connectors/sink.d/*.toml`: Connector templates
- `topology/sinks/business.d|infra.d/**/*.toml`: Business and infrastructure routes

### 2. Routing Model

Sink routing falls into two classes:

- `business.d/`: Outputs for specific business scenarios
- `infra.d/`: System outputs such as `default`, `miss`, `residue`, `error`, `monitor`

Key ideas:

- Business and system fallback outputs are governed separately
- Routes can match on `oml` or `rule`
- Each sink can configure `filter` and `expect`

Where:

- `filter` is a per-sink delivery condition: read the expression file and write only when the result equals `filter_expect` (default `true`); otherwise that sink is skipped. Events are not forwarded to an `intercept` group (that infrastructure route has been removed from the runtime)
- `expect` supports ratio or range checks to detect rule drift, routing anomalies, or output loss

## Where High Throughput Comes From

User-facing docs often emphasize “WPL is strong.” Architecturally, performance also depends on the runtime.

### 0. Rust and Async Runtime Foundation

WarpParse is built on Rust, which provides:

- A high performance ceiling for systems language workloads
- Ownership and borrowing to reduce memory safety risk
- A solid base for long-running concurrent data pipelines

On top of that, the runtime uses async I/O for network ingest, batching, and task coordination:

- Network sources and some sinks use async APIs
- Bounded channels, task groups, and async scheduling connect upstream and downstream
- CPU-heavy parsing and I/O-heavy ingest/send can run in parallel

The goal is not “everything async,” but placing I/O wait, batching, and parse concurrency where they fit best.

### 1. Minimal Source

- Source ingests; it does not carry heavy logic
- Protocol preprocessing moves to parse workers
- Reduces hot spots on ingest threads

### 2. Bounded Queues and Backpressure

- Bounded channels between source internals and the collector
- Picker does not pull blindly; burst and watermarks set pace
- When downstream blocks, upstream feels it instead of growing memory without bound

### 3. Zero-Copy

On the TCP path, `Arc<Vec<u8>>` / `RawData::ArcBytes`:

- Less copying between Source -> Parser -> Sink
- Especially valuable for high throughput and small frequent payloads
- Works with batching and buffer shrink to cap memory peaks

### 4. Batching

Batching is baseline runtime behavior, not an afterthought:

- Sources batch by event count and byte limits
- Picker may merge small batches at high watermarks
- Sinks may batch sends per target protocol

### 5. Toolchain vs Runtime Separation

WarpParse splits develop, validate, run, and recover into separate tools:

- `wproj`: init, check, statistics
- `wpgen`: generate test data
- `wparse`: batch or daemon run
- `wprescue`: replay rescue data

Day-to-day engineering does not need to cram everything into the main process.

## Availability, DR, and Observability

### 1. Run Modes

`wparse` supports two core modes:

- `batch`: Read until source end, then exit—offline validation, regression, file processing
- `daemon`: Long-running—network ingest and online pipelines

Architectural differences:

- `batch` does not start acceptors; it exits cleanly when sources finish
- `daemon` starts listener components and waits for connections

### 2. Rescue

When sinks need a safety net, WarpParse writes failures under the rescue directory.

The design records structured JSON lines, not only formatted text backups:

- `Record`: Can be restored as structured records
- `Raw`: Preserves the original string

Recovery via `wprescue` or runtime recovery paths re-enters `send_record` / `send_raw` so behavior matches live sending as closely as possible.

### 3. Monitor / Stat

Statistics can be configured per stage:

- pick
- parse
- sink

That is more useful than a single TPS number for locating bottlenecks in:

- ingest
- parsing
- enrichment/transform
- downstream output

## Extension Points

Extensions fall into two main areas.

### 1. Connector Extension

Implement `SourceFactory` / `SinkFactory` to add new source or sink types.

Constraints:

- Converge dynamic parameters into a static `Spec` first
- `validate_spec` only validates and converts
- `build` only consumes validated `Spec`
- Register uniformly in registry/startup

The ingest/egress system is **interface-based extension**:

- A new Source does not rewrite the main pipeline
- A new Sink does not invade WPL/OML
- The runtime depends on traits and build results, not concrete implementations

### 2. PipeProcessor Extension

When built-in WPL pipes are insufficient, register custom handlers via `PipeProcessor`:

- Decode, format, validate, and other local extensions
- No change to the main runtime pipeline
- WPL stays declarative at the call site

Prefer this for **local data processing**, not moving entire business logic back into a generic script runtime.

### 3. Knowledge Enrichment Extension

Enrichment is interface-based; query logic is not hard-coded in rules.

In current design:

- KnowDB exposes queries through a unified `QueryFacade`
- Underlying Providers may be thread-cloned memory, WAL + pool, or pure in-memory
- OML and the runtime consume the unified query API, not a specific SQLite connection

Engineering value:

- Enrichment can evolve without breaking the main path
- Runtime can switch backing stores by data size and resource model

## Design Boundaries

These boundaries are easy to confuse during integration.

### 1. `wproj check` Passing ≠ Pipeline Proven

`wproj check` mainly verifies:

- Configuration parses
- Obvious problems in connectors / routes / rules / models

It does **not** guarantee:

- Real data hits the intended WPL
- OML matches as expected
- Sinks connect to real targets

Validation still requires:

- `wparse batch`
- `wproj data stat`
- `miss.dat`
- `error.dat`
- Actual output on business target sinks

### 2. WPL/OML Are Models, Not the Deployment System

Rules answer how to parse and assemble; they do not own:

- source/sink lifecycle
- backpressure scheduling
- failure replay
- monitoring and statistics

Those belong to runtime architecture, not the rule languages.

### 3. KnowDB Is Read-Only Enrichment, Not Primary OLTP

Suitable for:

- Snapshot knowledge tables
- Lookup enrichment
- Lightweight queries

Not suitable for:

- High-frequency writes
- Online transaction processing
- Complex cross-system consistency

## Typical Integration Path

To onboard a new log pipeline from scratch:

1. `wproj init --mode full` for the standard layout.
2. Configure `conf/wparse.toml`, `connectors/`, and `topology/sources`.
3. Prepare representative samples; author WPL/OML.
4. Run `wparse batch` on samples; inspect `miss` / `error` / `default` outputs.
5. Configure business sinks and infra sinks.
6. After batch regression, switch to daemon / online ingest.
7. Add `expect`, monitor, rescue, and recovery for the pipeline.

This reflects recommended usage:

- Reproducible offline validation first
- Then online ingest
- Then DR, observability, and governance

## Summary

WarpParse is not a single rule language; it is a layered log ETL system:

- **Connector layer**: ingest and egress.
- **Collector/Picker layer**: backpressure and scheduling.
- **WPL/OML layer**: parsing, transform, and enrichment.
- **KnowDB/Rescue/Monitor layer**: runtime enhancements.

From an engineering lens:

**A rule-driven, connector-driven, backpressure-friendly log processing runtime.**

Compressed by capability:

- **Rust**: performance and memory safety foundation.
- **Async I/O + batching + backpressure**: high-throughput runtime.
- **WPL / OML DSL**: semantic rule modeling.
- **Source / Sink traits**: extensible ingest and egress.
- **KnowDB QueryFacade**: extensible knowledge enrichment.

## Further Reading

- [Wparse runtime configuration](../10-user/02-config/01-wparse.md)
- [Sources configuration overview](../10-user/02-config/02-sources.md)
- [Sink configuration](../10-user/02-config/03-sinks.md)
- Deeper design docs in repo `wp-core-docs/30-design/`:
  `01-architecture.md`, `02-event_prehook.md`, `03-pick_policy.md`,
  `06-zero_copy.md`, `08-knowledge_db.md`, `09-rescue.md`