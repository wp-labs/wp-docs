# MySQL Sink

MySQL sink 用于将解析后的记录写入 MySQL 表。它会根据 `columns` 生成 `INSERT IGNORE` 语句，适合幂等重试场景；仅接受 Record 数据（不支持 raw 输入）。

## 连接器定义

内置连接器 id 是 `mysql_sink`。初始化时按 id 排序生成 `connectors/sink.d/{nn}-mysql_sink.toml`。生成文件带工厂 `default_params`（`endpoint` 为 `mysql://localhost:3306`，并含 `batch_size = 1024`）。下面是建议写进项目的连接器定义：`endpoint` 用 `host:port`，密码写在连接器 params。

```toml
[[connectors]]
id = "mysql_sink"
type = "mysql"
allow_override = ["endpoint", "database", "table", "username", "batch", "columns"]

[connectors.params]
endpoint = "127.0.0.1:3306"
username = "root"
password = "dayu"
database = "wp_data"
table = "wp_events"
columns = ["wp_event_id", "payload"]
```

## 可用参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `endpoint` | string | MySQL 地址，必须是 `host:port`（例如 `127.0.0.1:3306`），不要写成 `mysql://...`。工厂 `default_params` 里的字符串是 `mysql://localhost:3306`，与拼接方式不一致，连接器 params 应写成 `host:port` |
| `username` | string | 用户名（默认 `root`） |
| `password` | string | 密码。**不在** sink 的 `allow_override` 里，应写在连接器 `[connectors.params]`，或自行把 `password` 加进 `allow_override`。参数缺失时回落 `MysqlConf` 默认值 `dayu` |
| `database` | string | 目标数据库（必填，工厂默认 `wp_data`） |
| `table` | string | 目标表名（工厂默认 `wp_events`；构建时若仍为空则用 sink 名称） |
| `columns` | array | 列名列表，决定写入字段顺序；工厂默认 `wp_event_id`、`payload` |
| `batch` / `batch_size` | int | 工厂 `allow_override` 含 `batch`，`default_params` 含 `batch_size = 1024`。`MysqlSink` 插入时不用这两个值决定条数：运行时交出的整批记录写进同一条 `INSERT IGNORE` |

## 配置示例

### 基础用法（参考 `extensions/tcp_mysql`）

```toml
version = "2.0"

[sink_group]
name = "all"
rule = ["/*"]
parallel = 8

[[sink_group.sinks]]
name = "main"
connect = "mysql_sink"

[sink_group.sinks.params]
endpoint = "127.0.0.1:3306"
username = "root"
database = "wparse"
table = "nginx_logs"
columns = ["sip", "timestamp", "http/request", "status", "size", "referer", "http/agent", "wp_event_id"]
```

密码写在连接器 params，不要写进上面的 sink params，除非把 `password` 加进 `allow_override`。

## 注意事项

- 只有当 `columns` 包含 `wp_event_id` 时，表结构才需包含该列；Sink 不会自动追加 `wp_event_id`。
- `columns` 中的字段名需与 OML 输出字段一致；缺失字段会以 `NULL` 写入。
- 可通过环境变量 `MYSQL_URL` 覆盖连接串（格式：`mysql://user:pass@host:port/db`）。
- 端到端示例可参考 `wp-examples/extensions/tcp_mysql/README.md`。
