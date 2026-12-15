# TCP Arrow Sink

Arrow 输出由 `tcp` 类型的 Sink 实现。内置连接器 ID 是 `tcp_arrow_sink`，使用 `protocol = "arrow"` 配置 Arrow 输出。

## 连接器定义

```toml
[[connectors]]
id = "tcp_arrow_sink"
type = "tcp"
allow_override = ["addr", "port", "protocol", "data_format", "tag", "tls", "compression", "encryption"]

[connectors.params]
addr = "127.0.0.1"
port = 9000
protocol = "arrow"
data_format = "arrow_ipc"
```

```toml
version = "2.0"

[sink_group]
name = "/sink/arrow"
oml = ["logs"]

[[sink_group.sinks]]
name = "arrow_out"
connect = "tcp_arrow_sink"
```

`addr` 默认 `127.0.0.1`，`port` 默认 `9000`。`tls`、`compression`、`encryption` 在 allow 列表中，对象写法与 [TCP Sink](./15-tcp_sink.md) 相同。`tcp_arrow_sink` 不使用 `max_connection_age_secs`，写了也会被忽略。

`data_format` 支持：

- `arrow_ipc`：默认值，发送裸 Arrow IPC Stream。
- `arrow_framed`：发送长度前缀包，包内为 `[4B tag 长度][tag][Arrow IPC]`。使用此模式时，可设置 `tag`，并让接收端使用长度分帧。

Schema 从首条 Record 推断；不通过 `fields` 参数声明。该 Sink 只接受 Record，发送失败会返回错误并进入重连流程。

依据：`wp-core-connectors 0.13.0` 的 `src/builtin.rs` 与 `src/sinks/tcp.rs`。
