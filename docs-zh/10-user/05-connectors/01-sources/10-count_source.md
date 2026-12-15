# Count Source

`count` Source 用于本地生成测试事件，不需要外部服务。每条事件的 payload 为 `{"count":1}`、`{"count":2}` 等递增 JSON，连接器定义 ID 为 `count_src`。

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

`batch` 是每批事件数，必须大于 0，默认 1。工厂默认不写 `total`；省略 `total` 表示持续生成，写上之后达到该条数 Source 返回 EOF。`interval_ms` 是批次间隔，默认 1000 毫秒；设为 0 时不等待。

依据：`wp-connectors v0.27.0` 的 `src/count/factory.rs` 与 `src/count/source.rs`。
