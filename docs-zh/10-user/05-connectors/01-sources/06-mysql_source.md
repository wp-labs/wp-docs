# MySQL Source

`mysql` Source 从指定表读取行，并把每行转成 JSON 事件。连接器定义 ID 为 `mysql_src`。

工厂生成的定义如下。`password` 不在 `allow_override` 里，模板也不写该键；未提供时回落 `MysqlConf` 的 `dayu`。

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

`endpoint`、`database`、`table` 均需提供非空值。运行时把 `endpoint` 当作 `host:port` 拼进 `mysql://user:pass@endpoint/database`。工厂默认的 `mysql://localhost:3306` 会拼出非法 URL，使用前改成 `127.0.0.1:3306`。密码写在连接器 `[connectors.params]`（或把 `password` 加进 `allow_override` 后再覆盖）。`batch` 是单次读取行数，工厂默认 1024；参数里没有 `batch` 时 Source 实现回退到 100。实现使用 `LIMIT ... OFFSET` 读取，并在 `./.run/.checkpoints/<source-key>.dat` 保存进度；因此使用期间应关注表数据变化对偏移量的影响。进程环境变量 `MYSQL_URL` 可覆盖拼接出的连接 URL。

依据：`wp-connectors v0.27.0` 的 `src/mysql/factory.rs`、`src/mysql/source.rs`、`src/mysql/config.rs`。
