# Syslog 源配置

本文档介绍 Syslog 源（kind=`syslog`）的监听参数、头部处理与标签。社区构建内置连接器 id 是 `syslog_src`；UDP 与 TCP 用同一个连接器，由 `protocol` 选择。

## 连接器定义

```toml
[[connectors]]
id = "syslog_src"
type = "syslog"
allow_override = [
  "addr", "port", "protocol",
  "tcp_recv_bytes", "udp_recv_buffer",
  "header_mode", "fast_strip", "instances"
]

[connectors.params]
addr = "0.0.0.0"
port = 514
protocol = "udp"
tcp_recv_bytes = 10485760
udp_recv_buffer = 8388608
header_mode = "skip"
fast_strip = false
instances = 1
```

## 支持的参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `addr` | string | `0.0.0.0` | 监听地址 |
| `port` | int | `514` | 监听端口；允许 `0` 或 `1..=65535` |
| `protocol` | string | `udp` | `udp` 或 `tcp`（大小写不敏感） |
| `tcp_recv_bytes` | int | `10485760` | TCP 接收缓冲（字节），必须大于 0 |
| `udp_recv_buffer` | int | `8388608` | UDP socket 接收缓冲（字节），必须大于 0 |
| `header_mode` | string | `skip` | 头部处理，见下表 |
| `fast_strip` | bool | `false` | `header_mode = "skip"` 时走快速去头 |
| `instances` | int | `1` | TCP 读实例数，范围 `1..=16`；UDP 忽略。大于 1 时实例 key 为 `{key}#1`、`{key}#2`（`key` 即本源配置里的 `key`，如 `syslog_tcp_1#1`） |

### header_mode

| 值 | 兼容别名 | 行为 |
|----|----------|------|
| `raw` | `keep` | 保留原始报文 |
| `skip` | `strip` | 去掉头部，只留消息体（默认） |
| `tag` | `parse` | 去掉头部，并写入 syslog 标签 |

无法识别的值会告警并按 `tag` 处理。

`fast_strip = true` 且模式为 `skip` 时，严格符合 RFC3164 / RFC5424 的报文走快速去头；对不上的文本仍走完整解析，避免误切。

## 配置示例

```toml
[[sources]]
enable = true
key = "syslog_udp_1"
connect = "syslog_src"
tags = ["protocol:udp"]

[sources.params]
addr = "0.0.0.0"
port = 514
protocol = "udp"
header_mode = "skip"
```

```toml
[[sources]]
enable = true
key = "syslog_tcp_1"
connect = "syslog_src"
tags = ["protocol:tcp"]

[sources.params]
addr = "0.0.0.0"
port = 1514
protocol = "tcp"
header_mode = "tag"
tcp_recv_bytes = 10485760
instances = 2
```

## 标签

`header_mode = "tag"`（或别名 `parse`）时，解析成功会写入：

- `syslog.pri`：PRI 数值的字符串
- `syslog.facility`：设施名（如 `kern`、`user`、`local0`），不是数字
- `syslog.severity`：严重性名（如 `emerg`、`err`、`info`），不是数字

`raw` / `skip` 不写入这些标签。

## 报文格式

RFC3164：

```text
<34>Oct 11 22:14:15 mymachine su: 'su root' failed for lonvick on /dev/pts/8
```

RFC5424：

```text
<165>1 2003-10-11T22:14:15.003Z mymachine.example.com evntslog - ID47 [exampleSDID@32473 iut="3" eventSource="Application" eventID="1011"] BOMAn application event log entry
```

## 相关文档

- [源配置基础](./01-sources_basics.md)
- [连接器管理](../index.md)
