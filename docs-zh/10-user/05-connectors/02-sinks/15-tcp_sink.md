# TCP Sink

TCP sink 将数据发到任意 TCP 服务端。内置连接器 id 是 `tcp_sink`，kind 为 `tcp`。

## 连接器定义

```toml
[[connectors]]
id = "tcp_sink"
type = "tcp"
allow_override = [
  "addr", "port", "framing", "protocol",
  "max_connection_age_secs", "tls", "compression", "encryption"
]

[connectors.params]
addr = "127.0.0.1"
port = 9000
framing = "line"   # line|len
```

## 可用参数

- `addr`：目标地址（IP 或主机名）。默认 `127.0.0.1`。
- `port`：目标端口（1–65535）。默认 `9000`。
- `framing`：`line`（默认，末尾追加 `\n`）或 `len`（发送 `<len><space><payload>`，不追加换行）。
- `protocol`：可覆盖。Arrow 输出请使用内置 `tcp_arrow_sink`，见 [TCP Arrow Sink](./27-arrow_ipc_sink.md)。
- `max_connection_age_secs`：连接最长存活秒数。未写时，纯文本不限制；启用 TLS 时默认 24 小时。设为 `0` 关闭。必须是非负整数。
- `tls` / `compression` / `encryption`：见下文。

## 使用示例

```toml
version = "2.0"

[sink_group]
name = "/sink/tcp_out"

[[sink_group.sinks]]
name = "tcp_out"
connect = "tcp_sink"

[sink_group.sinks.params]
addr = "127.0.0.1"
port = 9000
framing = "line"
max_connection_age_secs = 3600
```

## 分帧说明

- `line`：追加 `\n` 作为消息结束符
- `len`：发送 `<len><space><payload>`（不追加 `\n`）

对端 `tcp_src` 的 `framing = "auto"` 会先尝试长度前缀，再按行。文本链路若行首可能是“数字 + 空格”，应显式使用 `line`。

## TLS、压缩与加密

`tls`、`compression`、`encryption` 都是对象。客户端未设置 `ca` 时使用系统信任库；`insecure = true` 跳过服务端证书校验。`cert` 与 `key` 成对出现时作为客户端证书。`server_name` 可选，缺省用目标主机名。

```toml
[sink_group.sinks.params.tls]
enabled = true
ca = "/path/ca.crt"
server_name = "logs.example.com"

[sink_group.sinks.params.compression]
enabled = true
algo = "zstd"    # gzip | zstd，默认 zstd
level = 3

[sink_group.sinks.params.encryption]
enabled = true
algo = "aes-256-gcm"   # aes-256-gcm | sm4-gcm，默认 aes-256-gcm
key = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff"
```

接收端需要同一组压缩与加密参数。`encryption.key` 为 hex。
