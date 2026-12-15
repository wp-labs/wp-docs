# VictoriaLogs

VictoriaLogs sink 将日志通过 HTTP JSON Lines 写入 [VictoriaLogs](https://docs.victoriametrics.com/victorialogs/)。社区构建注册的连接器 id 是 `victorialogs_sink`，kind 为 `victorialogs`。

## 连接器定义

```toml
[[connectors]]
id = "victorialogs_sink"
type = "victorialogs"
allow_override = ["endpoint", "api_path", "timestamp_field", "timeout_secs", "tags"]

[connectors.params]
endpoint = "http://127.0.0.1:9428"
api_path = "/insert/jsonline"
timeout_secs = 60
```

`timestamp_field` 与 `tags` 没有工厂默认值。写入地址由 `endpoint` 与 `api_path` 拼接。

## 可用参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `endpoint` | string | `http://127.0.0.1:9428` | VictoriaLogs 服务地址，不能为空 |
| `api_path` | string | `/insert/jsonline` | 写入路径，不能为空 |
| `timestamp_field` | string | 无 | 从记录中取时间的字段名；缺省或字段不是时间类型时用当前 UTC 时间 |
| `timeout_secs` | number | `60` | HTTP 超时（秒），须大于 0 |
| `tags` | array | 无 | 附加到每条 JSON 的字段，元素为 `key:value`（只按第一个 `:` 拆分） |

正文按 JSON 格式化。`_msg` 是格式化后的记录，`_time` 是纳秒时间戳字符串。`tags` 里的键值会先写入同一条 JSON，再覆盖写入 `_msg` 与 `_time`。

## 配置示例

```toml
version = "2.0"

[sink_group]
name = "/sink/victorialogs"
oml  = ["logs"]

[[sink_group.sinks]]
name = "vlogs"
connect = "victorialogs_sink"

[sink_group.sinks.params]
endpoint = "http://127.0.0.1:9428"
api_path = "/insert/jsonline"
timestamp_field = "timestamp"
timeout_secs = 60
tags = ["env:prod", "app:wp"]
```

## 注意事项

- `endpoint`、`api_path` 为空会在校验阶段失败。
- 未配置 `timestamp_field`，或该字段缺失、不是时间类型时，`_time` 使用当前 UTC 时间。
- `tags` 中不含 `:` 的元素会被忽略。
