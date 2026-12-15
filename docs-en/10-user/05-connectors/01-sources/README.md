# Sources Configuration Guide

How to configure and use Warp Parse data sources.

## Contents

- [Source basics](./01-sources_basics.md)
- [File source](./02-file_source.md)
- [Kafka source](./03-kafka_source.md)
- [Syslog source](./04-syslog_source.md)
- [HTTP source](./05-http_source.md)
- [MySQL source](./06-mysql_source.md)
- [PostgreSQL source](./07-postgres_source.md)
- [TCP source](./08-tcp_source.md)
- [DataRecord metadata fields](./09-metadata.md)
- [Count test source](./10-count_source.md)

## Quick start

1. Read [Source basics](./01-sources_basics.md)
2. Open the guide for your source type
3. See connector management for connector definitions

## Supported source types

| Type | Description | Doc |
|------|-------------|-----|
| `file` | Read local files | [File source](./02-file_source.md) |
| `kafka` | Consume Kafka | [Kafka source](./03-kafka_source.md) |
| `syslog` | Syslog UDP/TCP | [Syslog source](./04-syslog_source.md) |
| `tcp` | TCP ingest | [TCP source](./08-tcp_source.md) |
| `http` | HTTP JSON/NDJSON | [HTTP source](./05-http_source.md) |
| `mysql` | Read MySQL table as JSON events | [MySQL source](./06-mysql_source.md) |
| `postgres` | Cursor-read PostgreSQL table | [PostgreSQL source](./07-postgres_source.md) |
| `count` | Generate test events | [Count source](./10-count_source.md) |

## Related

- [Connectors](../index.md)
- [Sinks guide](../02-sinks/index.md)
