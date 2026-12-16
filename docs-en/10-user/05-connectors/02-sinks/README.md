# Sinks Configuration Guide

Configure Warp Parse data outputs (Sinks). Read basics and routing first, then open a concrete type by category.

## Basics & routing

| Doc | Description |
|-----|-------------|
| [Sink basics](./00-sinks_basics.md) | Common Sink concepts |
| [defaults](./01-defaults.md) | Default behavior |
| [Sinks routing](./02-routing.md) | route / sink_group |

## By category

### Messaging & logs

| Type | Description | Doc |
|------|-------------|-----|
| `file` | Local files (roll / archive) | [File Sink](./12-file_sink.md) |
| `syslog` | Syslog UDP/TCP | [Syslog Sink](./13-syslog_sink.md) |
| `tcp` | TCP server | [TCP Sink](./15-tcp_sink.md) |
| `udp` | UDP datagrams | [UDP Sink](./29-udp_sink.md) |
| `kafka` | Kafka | [Kafka Sink](./18-kafka_sink.md) |
| `http` | HTTP send | [HTTP Sink](./22-http.md) |
| `victorialogs` | VictoriaLogs | [VictoriaLogs](./16-victorialogs.md) |

### Databases & search

| Type | Description | Doc |
|------|-------------|-----|
| `mysql` | MySQL | [MySQL Sink](./19-mysql_sink.md) |
| `postgres` | PostgreSQL | [PostgreSQL Sink](./23-postgresql_sink.md) |
| `doris` | Doris | [Doris Sink](./17-doris.md) |
| `clickhouse` | ClickHouse | [ClickHouse Sink](./21-clickhouse.md) |
| `elasticsearch` | Elasticsearch | [Elasticsearch Sink](./20-elasticsearch_sink.md) |
| `dmdb` | Dameng and related | [DMDB Sink](./24-dmdb_sink.md) |

### Metrics & observability

| Type | Description | Doc |
|------|-------------|-----|
| `prometheus` | Prometheus scrape | [Prometheus Sink](./14-prometheus_sink.md) |
| `victoriametrics` | VictoriaMetrics | [VictoriaMetrics Sink](./25-victoriametrics_sink.md) |

### Files / Arrow / test

| Type | Description | Doc |
|------|-------------|-----|
| `tcp`/`file` + Arrow | Arrow IPC | [Arrow IPC](./27-arrow_ipc_sink.md) · [Arrow File](./28-arrow_file_sink.md) |
| `count` | Counter | [Count Sink](./26-count_sink.md) |
| `blackhole` | Discard (placeholder/test); built-in id `blackhole_sink`; may override `sleep_ms`, `protocol` | — |
