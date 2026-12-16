# Sink 按记录分流（filter）

功能分别在 warp-fusion **0.18.0-alpha**（表达式）与 **0.18.1-alpha**（`.cond` 整行注释）引入；下文按当前 **0.20.1-alpha** 源码核对。  
与 warp-parse 共用 `wp-sink-filter`；语义与 [Sinks 路由](../05-connectors/02-sinks/02-routing.md) 一致，此处写 wfusion 侧用法。

## 做什么

一条规则只有一个 `yield`，`firing` / `resolved` 会进同一窗口。  
要在投递层把告警与恢复拆到不同 sink，给 `[[sink_group.sinks]]` 配 `filter`（表达式文件路径）即可，不必再写一条反向规则。

```toml
[sink_group]
name = "alert_split"
windows = ["lifecycle_alerts"]

[[sink_group.sinks]]
connect = "file_json"
name = "firing_lane"
filter = "filters/firing.cond"

[sink_group.sinks.params]
file = "alerts_firing.ndjson"

[[sink_group.sinks]]
connect = "file_json"
name = "resolved_lane"
filter = "filters/resolved.cond"

[sink_group.sinks.params]
file = "alerts_resolved.ndjson"
```

```text
# filters/firing.cond
$__wfu_status == chars(firing)

# filters/resolved.cond
$__wfu_status == chars(resolved)
```

| 字段 | 说明 | 默认 |
|------|------|------|
| `filter` | 表达式文件路径。相对路径相对**工作根**解析（也可用绝对路径） | 无（不过滤） |
| `filter_expect` | `true` = 匹配才投递；`false` = 不匹配才投递 | `true` |

工作根默认取配置文件所在目录；配置路径为 `conf/wfusion.toml` 时，取 `conf/` 的父目录。`--work-dir` 可覆盖此路径。

> `__wfu_status` 通常由声明了 `resolve` 的规则产出；但 `limits.max_instances` 拒收新 episode 时，firing 仍可能发出，这条记录没有 episode 跟踪字段，也不会有对应的 `resolved`。没启用生命周期或没有状态字段的记录不会匹配上面两条 filter。若需把没有状态字段的记录投到兜底 sink，可使用 `isset($__wfu_status)` 并设置 `filter_expect = false`。

## 表达式

- 比较：`==` `!=` `>` `>=` `<` `<=`，通配 `=*`
- 逻辑：`&&` `||` 括号
- 存在：`isset($field)`
- 字面量：`chars` / `symbol` / `int`(`digit`) / `float` / `bool` / `ip` / `time`

`time(...)` 支持 `%Y-%m-%d %H:%M:%S%.f`、`%Y-%m-%dT%H:%M:%S%.f`、`%Y/%m/%d %H:%M:%S%.f`、CLF（`%d/%b/%Y:%H:%M:%S`）、RFC 3339 与 RFC 2822 时间格式。

其它 WPL 类型（如 `ip_net`）不支持，加载期报错。

## `.cond` 注释（≥ 0.18.1-alpha）

以 `#` 或 `//` 开头的**整行**（可有前导空白）与空行会被忽略。  
字面量里的 `#` / `//`（如 `chars(#tag)`、`chars(http://a/b)`）保留。  
**不支持行内尾注释**。文件里只有注释、没有表达式 → 启动失败。

## 求值顺序

```text
规则产出 → filter → fields 投影 → wf_meta_disable → 发送
```

`filter` 在投影与 `wf_meta_disable` 之前跑，因此可按 `__wfu_status` 等元字段分流，即使该 sink 最终不输出这些字段。

## 失败行为

| 情况 | 行为 |
|------|------|
| 文件缺失 / 空 / 语法错误 | **启动失败** |
| 配在 blackhole / discard / devnull | **启动失败** |
| 走原始字符串投递的 sink | 调用期报错，不静默放行 |

过滤后批次为空时不触碰 sink（不会建空文件）。

更完整说明见 warp-fusion 仓库 `docs/useage/config/sink.md`「按记录分流」。
