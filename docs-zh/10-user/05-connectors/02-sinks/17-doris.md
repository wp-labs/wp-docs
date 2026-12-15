# Doris Sink

Doris sink 用于通过 Stream Load API 将数据批量写入 Apache Doris，适合日志类、明细类数据的高吞吐落库场景。

## 连接器定义

工厂定义（`wp-connectors` `DorisSinkFactory`）：

```toml
[[connectors]]
id = "doris_sink"
type = "doris"
allow_override = [
  "endpoint",
  "database",
  "table",
  "user",
  "password",
  "timeout_secs",
  "timeout",
  "max_retries",
  "retries",
  "headers",
  "protocol"
]

[connectors.params]
endpoint = "http://localhost:8040"
database = "wp_data"
table = "wp_events"
user = "root"
password = ""
timeout_secs = 60
max_retries = 3
```

`timeout`、`retries` 分别是 `timeout_secs`、`max_retries` 的别名，解析时先读主键。工厂默认参数里已经有主键，只写别名不会盖掉默认超时或重试。没有 `batch_size`。`protocol = "arrow"` 时把记录编码成 Arrow IPC 再 Stream Load；省略或其他值走 JSON Lines。

## 可用参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `endpoint` | string | Doris Stream Load 地址（必填，推荐使用 BE HTTP 端口，如 `http://host:8040`） |
| `user` | string | Doris 用户名（可选，默认 `root`） |
| `password` | string | Doris 密码（可选） |
| `database` | string | 目标数据库（必填） |
| `table` | string | 目标表名（必填）。支持从解析结果中获取表名，例如 `wp_nginx_#{referer}`|
| `timeout_secs` | int | 单次请求超时秒数（默认 `60`，必须大于 0）。别名 `timeout` |
| `max_retries` | int | 写入失败重试次数（默认 `3`，须 `>= -1`）。别名 `retries` |
| `headers` | table | Stream Load 自定义 Header（可选），值为字符串，如 `columns`、`strict_mode`、`max_filter_ratio` |
| `protocol` | string | `arrow` 走 Arrow Stream Load；省略则为文本 JSON Lines |

## 配置示例

### 基础用法（参考 `extensions/doris`）

```toml
version = "2.0"

[sink_group]
name = "doris"
rule = ["*"]
batch_timeout_ms = 5000
parallel = 4

[[sink_group.sinks]]
name = "doris_stream_load"
connect = "doris_sink"

[sink_group.sinks.params]
endpoint = "http://localhost:8040"
database = "test_db"
table = "wp_nginx"
user = "root"
password = ""
timeout_secs = 60
max_retries = 1
```

### 指定 Stream Load 列映射

```toml
[sink_group.sinks.params.headers]
strip_outer_array = "false"
max_filter_ratio = "0.1"
columns = "wp_event_id,wp_src_key,sip,timestamp,`http/request`,size,referer,`http/agent`"
```

### 动态表名

Doris sink 支持在 `table` 参数中使用字段占位符，运行时根据记录字段值生成最终目标表名。

例如：

```toml
[sink_group.sinks.params]
endpoint = "http://localhost:8040"
database = "test_db"
table = "wp_nginx_#{referer}"
user = "root"
password = ""
timeout_secs = 60
max_retries = 3
```

如果输入记录中 `referer = "bucket_0001"`，最终会写入：

```text
test_db.wp_nginx_bucket_0001
```

动态模板支持多个占位符：

```toml
table = "wp_nginx_#{tenant}_#{day}"
```

对应记录字段：

```text
tenant = "acme"
day = "20260528"
```

最终表名为：

```text
wp_nginx_acme_20260528
```

#### 动态表写入语义

- 一个 `_stream_load` 请求只能写入一张 Doris 表。
- 当一个批次中出现多个最终表名时，Doris sink 会先按最终表名分组，再对每张表分别发起一次 Stream Load 请求。
- 同一个批次内，目标表相同的记录会合并到同一个请求中。
- 动态表占位符字段仍会写入 JSON payload，目标表需要能接受这些列。

例如 `table = "wp_nginx_#{referer}"` 时，`referer` 既参与表名，也会作为普通列出现在 JSON 行里。

#### 动态表字段要求

- 占位符字段必须存在。
- 占位符字段必须是字符串类型。
- 如果占位符字段缺失，或者字段值不是字符串，当前批次写入会失败。
- 替换后的表名不会由 sink 做额外合法性校验；如果表名包含 Doris 不支持的字符或目标表不存在，会由 Doris 返回错误。
- 动态表不会自动创建，需要提前建表，且表结构应与实际写入 payload 中的字段一致。

#### 推荐用法

动态表字段建议使用低基数字段，例如租户、业务线、日期桶或固定 bucket：

```text
referer = "bucket_0000"
referer = "bucket_0001"
referer = "bucket_0002"
```

对应表：

```text
wp_nginx_bucket_0000
wp_nginx_bucket_0001
wp_nginx_bucket_0002
```

不建议使用每条记录都唯一的字段作为动态表字段，否则会导致大量 Doris 表和大量 Stream Load 请求，带来明显的元数据与写入开销。
