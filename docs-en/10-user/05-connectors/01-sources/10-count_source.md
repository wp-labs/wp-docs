# Count Source

The `count` source generates local test events and does not need an external service. Each event payload is increasing JSON such as `{"count":1}`, `{"count":2}`. The connector definition id is `count_src`.

```toml
[[connectors]]
id = "count_src"
type = "count"
allow_override = ["batch", "total", "interval_ms"]

[connectors.params]
batch = 1
interval_ms = 1000
```

```toml
[[sources]]
key = "count_demo"
connect = "count_src"
enable = true
```

`batch` is events per batch, must be greater than 0, default 1. The factory does not write `total` by default; omitting `total` means continuous generation, and setting it returns EOF after that many events. `interval_ms` is the batch interval, default 1000 ms; `0` means no wait.

Source: `wp-connectors v0.27.0` (`src/count/factory.rs`, `src/count/source.rs`).
