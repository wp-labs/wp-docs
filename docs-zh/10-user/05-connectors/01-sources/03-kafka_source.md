# Kafka 源配置

> Kafka 源已在 `wp-connectors v0.27.0` 实现，并由 `warp-parse 0.42.0` 注册；使用时需启用包含 Kafka 的构建特性。

Kafka 源从 Apache Kafka 消费消息。主题可以是逗号分隔的字符串，也可以是字符串数组。消费者组、librdkafka 参数和凑批大小都在连接器参数里配置。

启动时会尝试创建尚不存在的主题（1 个分区、副本因子 1）。创建失败且不是“主题已存在”时会记错误并继续。

## 连接器定义

```toml
[[connectors]]
id = "kafka_src"
type = "kafka"
allow_override = [
  "brokers", "topic", "group_id", "config",
  "data_format", "batch_size", "batch_timeout_ms", "batch_max_bytes"
]

[connectors.params]
brokers = "localhost:9092"
topic = "wp_events"
group_id = "wp_events_group"
config = ["auto.offset.reset=latest", "enable.auto.commit=true"]
data_format = "ndjson"
batch_size = 0
batch_timeout_ms = 1
batch_max_bytes = 262144
```

## 支持的参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `brokers` | string | `localhost:9092` | bootstrap servers，不能为空 |
| `topic` | string 或 string 数组 | `wp_events` | 主题；字符串按逗号拆分 |
| `group_id` | string | `wp_events_group` | 消费者组 |
| `config` | string 数组 | 见上 | librdkafka 参数，`key=value`，键使用点号 |
| `data_format` | string | `ndjson` | `ndjson`、`arrow_ipc`、`arrow_framed` |
| `batch_size` | int | `0` | 单批最大条数；`0` 表示不按条数限制 |
| `batch_timeout_ms` | int | `1` | 凑批时单次读取最长等待（毫秒）；`0` 表示不等待 |
| `batch_max_bytes` | int | `262144` | 单批最大字节；`0` 表示不按字节限制 |

`config` 的键是 librdkafka 的点号形式，例如 `auto.offset.reset`、`security.protocol`、`sasl.mechanisms`。下划线形式不会被库识别。等号右侧整段作为值。

`batch_size` 与 `batch_max_bytes` 同时为 `0` 且 `batch_timeout_ms > 0` 会被拒绝（单批没有大小上限）。

`data_format` 决定 payload 如何解码为记录：`ndjson` 按行，`arrow_ipc` 为 Arrow IPC Stream，`arrow_framed` 为带 tag 的长度帧。未知值会在校验阶段失败。

## 配置示例

### 基础消费

```toml
[[sources]]
enable = true
key = "kafka_access_logs"
connect = "kafka_src"

[sources.params]
brokers = "localhost:9092"
topic = "nginx_access_log"
group_id = "wp_events_group"
```

多主题可以写成 `topic = "a,b"`，或 `topic = ["a", "b"]`。

### librdkafka 参数

```toml
[sources.params]
config = [
  "auto.offset.reset=earliest",
  "enable.auto.commit=false",
  "session.timeout.ms=30000",
  "fetch.min.bytes=1"
]
```

### SASL / TLS

```toml
[sources.params]
config = [
  "security.protocol=SASL_SSL",
  "sasl.mechanisms=PLAIN",
  "sasl.username=consumer_user",
  "sasl.password=consumer_pass",
  "ssl.ca.location=/path/to/ca.pem"
]
```

### Arrow payload

```toml
[sources.params]
data_format = "arrow_ipc"
batch_size = 0
batch_max_bytes = 262144
batch_timeout_ms = 1
```

## 相关文档

- [源配置基础](./01-sources_basics.md)
- [连接器管理](../index.md)
