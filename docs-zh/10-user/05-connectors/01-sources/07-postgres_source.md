# PostgreSQL Source

`postgres` Source 按游标增量轮询 PostgreSQL 表，连接器定义 ID 为 `postgres_src`。

工厂生成的定义如下：

```toml
[[connectors]]
id = "postgres_src"
type = "postgres"
allow_override = ["endpoint", "database", "schema", "table", "username", "password", "batch", "cursor_column", "cursor_type", "start_from", "start_from_format", "poll_interval_ms", "error_backoff_ms"]

[connectors.params]
endpoint = "127.0.0.1:5432"
database = "wp_data"
schema = "public"
table = "wp_events"
username = "root"
password = "dayu"
batch = 5000
cursor_column = "id"
cursor_type = "int"
poll_interval_ms = 1000
error_backoff_ms = 2000
```

```toml
[[sources]]
key = "postgres_events"
connect = "postgres_src"
enable = true
```

`endpoint`、`database`、`schema`、`table`、`cursor_column` 不得为空。`cursor_type` 支持 `int` 和 `time`；`start_from_format` 仅适用于 `time` 游标，且需同时设置 `start_from`。`batch` 必须大于 0，`poll_interval_ms` 至少 100，`error_backoff_ms` 至少 200。进程环境变量 `POSTGRES_URL` 可覆盖拼接出的连接 URL。

依据：`wp-connectors v0.27.0` 的 `src/postgres/factory.rs`、`src/postgres/source.rs`、`src/postgres/config.rs`。
