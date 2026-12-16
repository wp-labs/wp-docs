# UDP Sink

UDP sink 把每条消息作为**独立 UDP 数据报**发往目标地址；没有分帧、TLS 和重连（UDP 本身无连接语义）。

## 连接器定义

```toml
[[connectors]]
id = "udp_sink"
type = "udp"
allow_override = ["addr", "port", "fmt", "send_buffer_size", "protocol"]

[connectors.params]
addr = "127.0.0.1"
port = 514
fmt = "raw"
send_buffer_size = 65536
```

`protocol` 在白名单里，当前 UDP 实现不读取它，改它不会切换传输或编码。

## 可用参数

- `addr`：目标地址，默认 `127.0.0.1`。构建 Sink 时通过 UDP socket 解析目标；域名解析结果只在构建时使用。
- `port`：目标端口（1–65535），默认 `514`。
- `fmt`：Record 输出格式，默认 `raw`。支持 `json`、`csv`、`show`、`kv`、`raw`、`proto`、`proto-text`。
- `send_buffer_size`：内核发送缓冲区大小（字节），默认 `65536`，必须在 `1..=67108864` 范围内。

`addr` 非字符串、整数类型的 `port` 超出 1–65535，以及非整数或超出范围的 `send_buffer_size`，都会在构建 Sink 时被拒绝。系统若无法设置有效范围内的发送缓冲区，Sink 构建也会失败。`fmt` 可以通过 Sink 实例参数覆盖。

## 配置示例

```toml
version = "2.0"
[sink_group]
name = "/sink/udp_basic"
oml  = ["application_logs"]

[[sink_group.sinks]]
name = "udp_output"
connect = "udp_sink"
params = { addr = "127.0.0.1", port = 5514 }
```

## 行为说明

- **一条消息一个 datagram**：`sink_str` / `sink_record` 每次调用发一个数据报，批量接口逐条发送，不合并、不追加分隔符。
- **Record 格式**：`sink_record` 使用 `fmt` 指定的格式序列化记录，默认 Raw。
- **发送错误按瞬时错误处理**：UDP 无连接，不重建 socket；典型场景是对端未监听时内核返回一次 `Connection refused`，下一次发送即可成功。持续失败时按既有 rescue 流程处理。
- **单报文大小受平台限制**：超过上限时该条发送失败（`Message too long`），失败记录走 rescue 流程。Linux 上限约 65507 字节，macOS 默认 `net.inet.udp.maxdgram` 为 9216 字节。
- **不支持限速**：`rate_limit` 对 UDP sink 不生效（与 `syslog` 的 UDP 模式一致）。
- **目标地址在构建期解析**：域名只在建 sink 时解析一次，DNS 变更需重启；双栈域名按解析结果顺序取第一个地址。
