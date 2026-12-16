# Count Sink

The `count` sink counts received Records and writes debug-level logs. It does not send data to an external system and does not accept raw text or byte input. The connector definition id is `count_sink`.

```toml
[[connectors]]
id = "count_sink"
type = "count"

[connectors.params]
```

```toml
version = "2.0"

[sink_group]
name = "/sink/count"
oml = ["application_logs"]

[[sink_group.sinks]]
name = "counter"
connect = "count_sink"
```

Count Sink has no overridable connection parameters. It is useful for local checks that data reaches the pipeline. It counts per-batch and cumulative records; enable debug logging to see the stats lines. On stop it only emits a stop log.

Source: `wp-connectors v0.27.0` (`src/count/factory.rs`, `src/count/sink.rs`).
