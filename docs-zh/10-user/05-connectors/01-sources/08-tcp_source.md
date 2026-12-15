# TCP 源配置

本文档介绍通用 TCP 源（kind=`tcp`）的使用方式、分帧模式与与 TCP Sink 的联动示例。

## 功能概览

- 支持三种分帧模式：
  - `line`：按换行符分帧；行末的 CR/空格/Tab 会被去除
  - `len`：长度前缀（RFC 6587 octet-counting）：`<len><SP><payload>`
  - `auto`（默认）：先尝试长度前缀，取不到再按行

## 连接器定义（source.d）

```toml
# 生成文件名：connectors/source.d/{nn}-tcp_src.toml
[[connectors]]
id = "tcp_src"
type = "tcp"
# 允许覆写的键，兼容 syslog 的常见命名
allow_override = [
  "addr", "port", "framing", "tcp_recv_bytes", "instances",
  "data_format", "tls", "compression", "encryption"
]

[connectors.params]
addr = "0.0.0.0"
port = 9000
framing = "auto"          # auto|line|len
tcp_recv_bytes = 256000
instances = 1             # 1..=16
data_format = "ndjson"    # ndjson | arrow_ipc | arrow_framed
```

## 源配置（wpsrc.toml）

```toml
[[sources]]
key = "tcp_in"
connect = "tcp_src"
enable = true
tags = ["source:tcp", "type:raw"]

[sources.params]
port = 19000
framing = "auto"
instances = 2
data_format = "ndjson"
```


## 分帧模式详解

### line（换行）
- 适用：文本日志、人工/脚本推送、简单工具（nc/tail）链路
- 行尾会去掉 `\r`/空格/Tab；建议发送端每条以 `\n` 结尾

### len（长度前缀）
- 形如：`5 hello` → 表示下一条 payload 长度为 5 字节（不包含前缀中的空格）
- 适用：payload 可能包含换行/二进制的场景（例如多行日志、堆栈、压缩片段）
- 接收端约束：长度最大 10MB、前缀最多 10 位十进制，异常时丢弃当前尝试，避免内存膨胀

### auto（自动）
- 先尝试长度前缀，取不到再按行
- 若已检测到“长度前缀进行中”（读到 `<digits><SP>` 但 payload 未到齐），会继续等待，而不会回退按行，避免误切分

## data_format

`data_format` 决定收到的字节如何解码，取值 `ndjson`（默认）、`arrow_ipc`、`arrow_framed`。未知值会在校验阶段失败。它不改变分帧方式：分帧仍由 `framing` 决定。

## TLS、压缩与加密

这三项是对象，写在连接器参数里。`tls.enabled` 不是 `true` 时不启用 TLS。Source 作为服务端时，`cert` 与 `key` 必须成对出现；`ca` 可选，用于校验客户端证书。

```toml
[sources.params.tls]
enabled = true
cert = "/path/server.crt"
key = "/path/server.key"
# ca = "/path/client-ca.crt"

[sources.params.compression]
enabled = true
algo = "zstd"    # gzip | zstd，默认 zstd
level = 3

[sources.params.encryption]
enabled = true
algo = "aes-256-gcm"   # aes-256-gcm | sm4-gcm
key = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff"
```

压缩在加密之前编码，接收端按同一组参数解码。`encryption.key` 为 hex。

## 与 TCP Sink 联动

对端使用内置 `tcp_sink`（kind=`tcp`）。两边的 `framing` 需要一致；启用 TLS 或压缩/加密时，两端参数也要一致。

```toml
version = "2.0"

[sink_group]
name = "/sink/tcp_out"

[[sink_group.sinks]]
name = "tcp_out"
connect = "tcp_sink"

[sink_group.sinks.params]
addr = "127.0.0.1"
port = 19000
framing = "line"
```

## 常见问题（FAQ）

- 问：文本以"数字+空格"开头会不会被误判为长度前缀？
  - 答：在 `auto` 模式下，确有可能；可通过 `framing="line"` 避免
- 问：为什么推荐生产中用 `len`？
  - 答：边界明确、对二进制/多行更稳健；很多 syslog/TCP 等生产链路推荐/默认使用 octet‑counting

## 最佳实践

- 仅文本：`framing="line"`
- 多行/二进制：`framing="len"`（或 `auto` 默认）
- 快速联调：`framing="line"`，配合 `nc -lk <port>`

## 相关文档

- [源配置基础](./01-sources_basics.md)
- [TCP Sink 配置](../02-sinks/15-tcp_sink.md)
