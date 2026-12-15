# MySQL Source

The `mysql` source reads rows from a table and turns each row into a JSON event. The connector definition id is `mysql_src`.

The factory-generated definition looks like this. `password` is not in `allow_override`, and the template does not write that key; when omitted it falls back to `MysqlConf`'s `dayu`.

```toml
[[connectors]]
id = "mysql_src"
type = "mysql"
allow_override = ["endpoint", "database", "table", "username", "batch"]

[connectors.params]
endpoint = "127.0.0.1:3306"
database = "wp_data"
table = "wp_events"
username = "root"
batch = 1024
```

```toml
[[sources]]
key = "mysql_events"
connect = "mysql_src"
enable = true
```

`endpoint`, `database`, and `table` must be non-empty. At runtime `endpoint` is treated as `host:port` and assembled into `mysql://user:pass@endpoint/database`. The factory default `mysql://localhost:3306` produces an invalid URL; change it to `127.0.0.1:3306` before use. Put the password in the connector `[connectors.params]` (or add `password` to `allow_override` and override it). `batch` is rows per read; factory default is 1024; if `batch` is absent the source implementation falls back to 100. The implementation reads with `LIMIT ... OFFSET` and stores progress under `./.run/.checkpoints/<source-key>.dat`; watch how table changes interact with that offset. Process env `MYSQL_URL` can override the assembled connection URL.

Source: `wp-connectors v0.27.0` (`src/mysql/factory.rs`, `src/mysql/source.rs`, `src/mysql/config.rs`).
