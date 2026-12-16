# PostgreSQL Sink

PostgreSQL Sink 的连接器类型是 `postgres`，定义 ID 为 `postgres_sink`。它把 OML 输出的 Record 按 `columns` 指定的顺序批量写入表；不接受 raw 输入。

## 配置

工厂 `default_params` 是 `endpoint = "localhost:5432"`、`database = "wp_data"`、`table = "wp_events"`、`username = "root"`、`columns = ["wp_event_id", "payload"]`、`batch_size = 1024`。项目配置建议写成 `127.0.0.1:5432`。`password` 不在 `allow_override` 里，模板也不写该键。下面是可写进项目的连接器；密码放在连接器 params，不要指望 sink params 覆盖它，除非把 `password` 加进白名单。

```toml
[[connectors]]
id = "postgres_sink"
type = "postgres"
allow_override = ["endpoint", "database", "table", "username", "batch", "columns"]

[connectors.params]
endpoint = "127.0.0.1:5432"
database = "wp_data"
username = "root"
password = "${SEC_PASSWORD}"
table = "wp_events"
columns = ["wp_event_id", "payload"]
```

```toml
version = "2.0"

[sink_group]
name = "/sink/postgres"
oml = ["nginx_access"]

[[sink_group.sinks]]
name = "main"
connect = "postgres_sink"
```

`endpoint` 是 `host:port`，`database` 是数据库名，`table` 是目标表；`columns` 必须是字符串数组。记录缺少某列时，该列写入 `NULL`。连接 URL 可由进程环境变量 `POSTGRES_URL` 覆盖。

参数缺失时回落 `PostgresConf` 默认值：`password = "dayu"`，`database = "wparse"`。工厂模板已经写了 `database = "wp_data"`，因此实际库名以模板为准，不会落到 `wparse`。

当前工厂定义同时出现 `batch` 和 `batch_size`，但 Sink 实现直接写入上游交付的 Record 批次，没有使用这两个值控制批量。因此这里不把它们作为可用的批量调节参数介绍。

当前实现生成 `INSERT INTO ... VALUES ...`，没有 `ON CONFLICT` 处理；若重试可能遇到唯一键冲突，需要在数据库侧或上游流程中处理。字段值会转成字符串并转义单引号，不提供数据库类型映射。

依据：`wp-connectors v0.27.0` 的 `src/postgres/factory.rs`、`src/postgres/config.rs` 与 `src/postgres/sink.rs`。
