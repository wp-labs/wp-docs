# Sinks 配置指南

本指南介绍如何配置和使用 Warp Parse 的各种数据输出（Sink）。先读基础与路由，再按类别打开具体 type。

## 基础与路由

| 文档 | 说明 |
|------|------|
| [Sink 基础](./00-sinks_basics.md) | Sink 通用概念 |
| [defaults](./01-defaults.md) | 默认行为 |
| [Sinks 路由](./02-routing.md) | route / sink_group |

## 按类别查阅

### 消息与日志通道

| 类型 | 说明 | 文档 |
|------|------|------|
| `file` | 本地文件（滚动、归档） | [File Sink](./12-file_sink.md) |
| `syslog` | Syslog UDP/TCP | [Syslog Sink](./13-syslog_sink.md) |
| `tcp` | TCP 服务端 | [TCP Sink](./15-tcp_sink.md) |
| `udp` | UDP 数据报 | [UDP Sink](./29-udp_sink.md) |
| `kafka` | Kafka | [Kafka Sink](./18-kafka_sink.md) |
| `http` | HTTP 发送 | [HTTP Sink](./22-http.md) |
| `victorialogs` | VictoriaLogs | [VictoriaLogs](./16-victorialogs.md) |

### 数据库与检索

| 类型 | 说明 | 文档 |
|------|------|------|
| `mysql` | MySQL | [MySQL Sink](./19-mysql_sink.md) |
| `postgres` | PostgreSQL | [PostgreSQL Sink](./23-postgresql_sink.md) |
| `doris` | Doris | [Doris Sink](./17-doris.md) |
| `clickhouse` | ClickHouse | [ClickHouse Sink](./21-clickhouse.md) |
| `elasticsearch` | Elasticsearch | [Elasticsearch Sink](./20-elasticsearch_sink.md) |
| `dmdb` 等 | 达梦等 | [DMDB Sink](./24-dmdb_sink.md) |

### 指标与可观测

| 类型 | 说明 | 文档 |
|------|------|------|
| `prometheus` | Prometheus 暴露 | [Prometheus Sink](./14-prometheus_sink.md) |
| `victoriametrics` | VictoriaMetrics | [VictoriaMetrics Sink](./25-victoriametrics_sink.md) |

### 文件 / Arrow / 测试

| 类型 | 说明 | 文档 |
|------|------|------|
| `tcp`/`file` + Arrow | Arrow IPC | [Arrow IPC](./27-arrow_ipc_sink.md) · [Arrow File](./28-arrow_file_sink.md) |
| `count` | 计数 | [Count Sink](./26-count_sink.md) |
| `blackhole` | 丢弃（占位/测试）；内置 id `blackhole_sink`，可覆盖 `sleep_ms`、`protocol` | — |
