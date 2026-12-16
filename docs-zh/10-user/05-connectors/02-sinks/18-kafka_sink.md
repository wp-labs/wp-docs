# Kafka Sink

Kafka sink 用于将数据输出到 Apache Kafka。启动时会尝试创建目标 topic（使用 `num_partitions`/`replication` 作为分区与副本配置）。

## 连接器定义

内置连接器 id 是 `kafka_sink`。初始化时按 id 排序生成 `connectors/sink.d/{nn}-kafka_sink.toml`。

```toml
[[connectors]]
id = "kafka_sink"
type = "kafka"
allow_override = [
  "brokers", "topic", "fmt", "protocol",
  "num_partitions", "replication", "config",
  "data_format", "tag"
]

[connectors.params]
brokers = "localhost:9092"
topic = "wp_events"
fmt = "json"
protocol = "text"
num_partitions = 1
replication = 1
data_format = "arrow_ipc"
# config = ["compression.type=snappy", "acks=all"]
```

## 可用参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `brokers` | string | Kafka bootstrap servers（逗号分隔，必填）。默认 `localhost:9092` |
| `topic` | string | 目标 topic（必填）。默认 `wp_events` |
| `fmt` | string | 文本协议下的输出格式：`json`、`csv`、`show`、`kv`、`raw`、`proto`、`proto-text`。默认 `json` |
| `protocol` | string | `arrow` 时按 Arrow 发送；其他值或省略为文本。默认 `text` |
| `data_format` | string | 仅 `protocol = "arrow"` 时生效：`arrow_ipc`（默认）或 `arrow_framed` |
| `tag` | string | `arrow_framed` 的帧标签，默认空字符串 |
| `num_partitions` | int | 自动创建 topic 的分区数（默认 1） |
| `replication` | int | 自动创建 topic 的副本数（默认 1） |
| `config` | string/array | 生产者配置，`key=value`，键使用 librdkafka 点号形式。值在第一个 `=` 处截断 |

## 配置示例

### 基础用法

```toml
version = "2.0"

[sink_group]
name = "/sink/kafka"
oml  = ["example2"]

[[sink_group.sinks]]
name = "kafka_out"
connect = "kafka_sink"

[sink_group.sinks.params]
brokers = "localhost:9092"
topic = "wp.testcase.events.parsed"
```

### 自定义生产者参数与格式

```toml
[[sink_group.sinks]]
name = "kafka_out"
connect = "kafka_sink"

[sink_group.sinks.params]
topic = "app.events"
num_partitions = 3
replication = 1
config = [
  "compression.type=snappy",
  "acks=all",
  "linger.ms=5"
]
```

### Arrow

```toml
[sink_group.sinks.params]
topic = "wp_events"
protocol = "arrow"
data_format = "arrow_framed"
tag = "events"
```

`data_format` 默认 `arrow_ipc`。只有 `protocol = "arrow"` 时才会按它编码。

## 注意事项

- `config` 传给 Kafka producer（rdkafka），条目写成 `key=value`，键使用点号（如 `compression.type`、`linger.ms`）。Sink 用 `split('=')`，只保留第一个 `=` 之后的那一段；值里再出现 `=` 会被截掉。Source 用 `split_once('=')`，等号右侧整段都保留。
- `protocol = "arrow"` 时忽略 `fmt`，按 `data_format` 发送 Arrow IPC；`arrow_framed` 会带上 `tag`。
- 若集群禁用自动建 topic，请提前在 Kafka 中创建目标 topic。
- 完整示例可参考 `wp-examples/extensions/kafka/README.md`。
