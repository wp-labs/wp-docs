# Count Sink

`count` Sink 用于统计收到的 Record 数量，并以 debug 级别写入日志；它不把数据发送到外部系统，也不接受 raw 文本或字节输入。连接器定义 ID 为 `count_sink`。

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

Count Sink 没有可覆盖的连接参数，适合在本地验证管道是否有数据到达。它统计每批记录数及累计数；需开启 debug 日志才能看到统计行。停止时只输出停止日志。

依据：`wp-connectors v0.27.0` 的 `src/count/factory.rs` 与 `src/count/sink.rs`。
