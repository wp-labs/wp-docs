# PostgreSQL Source

The `postgres` source incrementally polls a PostgreSQL table with a cursor. The connector definition id is `postgres_src`.

Factory-generated definition:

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

`endpoint`, `database`, `schema`, `table`, and `cursor_column` must be non-empty. `cursor_type` supports `int` and `time`; `start_from_format` applies only to `time` cursors and requires `start_from`. `batch` must be greater than 0, `poll_interval_ms` at least 100, and `error_backoff_ms` at least 200. Process env `POSTGRES_URL` can override the assembled connection URL.

Source: `wp-connectors v0.27.0` (`src/postgres/factory.rs`, `src/postgres/source.rs`, `src/postgres/config.rs`).
