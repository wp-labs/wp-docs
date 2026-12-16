# Kafka Sink

The Kafka sink writes data to Apache Kafka. On start it tries to create the target topic using `num_partitions` / `replication`.

## Connector Definition

The built-in connector id is `kafka_sink`. Initialization writes `connectors/sink.d/{nn}-kafka_sink.toml` ordered by id.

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

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `brokers` | string | Kafka bootstrap servers (comma-separated, required). Default `localhost:9092` |
| `topic` | string | Target topic (required). Default `wp_events` |
| `fmt` | string | Text-protocol output format: `json`, `csv`, `show`, `kv`, `raw`, `proto`, `proto-text`. Default `json` |
| `protocol` | string | `arrow` sends Arrow; any other value or omit means text. Default `text` |
| `data_format` | string | Only when `protocol = "arrow"`: `arrow_ipc` (default) or `arrow_framed` |
| `tag` | string | Frame tag for `arrow_framed`, default empty string |
| `num_partitions` | int | Partitions when auto-creating the topic (default 1) |
| `replication` | int | Replication when auto-creating the topic (default 1) |
| `config` | string/array | Producer config as `key=value` with librdkafka dotted keys. Value is cut at the first `=` |

## Examples

### Basic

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

### Custom producer settings and format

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

`data_format` defaults to `arrow_ipc`. Encoding follows it only when `protocol = "arrow"`.

## Notes

- `config` is passed to the Kafka producer (rdkafka) as `key=value` with dotted keys (for example `compression.type`, `linger.ms`). The sink uses `split('=')` and keeps only the segment after the first `=`; further `=` characters in the value are dropped. The source uses `split_once('=')` and keeps the entire right-hand side.
- With `protocol = "arrow"`, `fmt` is ignored and Arrow IPC is sent per `data_format`; `arrow_framed` includes `tag`.
- If the cluster disables auto topic creation, create the topic in Kafka first.
- Full examples: `wp-examples/extensions/kafka/README.md`.
