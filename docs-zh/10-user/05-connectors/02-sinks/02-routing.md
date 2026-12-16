# Sinks 路由
<!-- 角色：使用配置者 | 最近验证：2025-12-11 -->

目标
- 基于目录式 routes（business.d/infra.d）配置路由分发；理解业务组与基础组的差异及命名规则。

核心概念（单点定义见 [Sink 配置](../../02-config/03-sinks.md)）
- 业务组 business.d：面向场景输出.
- 基础组 infra.d：系统级输出（default/miss/residue/error/monitor）。

目录与命名
- 业务组：`$SINK_ROOT/business.d/**/*.toml`，支持子目录递归；每个路由文件一个组。
- 基础组：`$SINK_ROOT/infra.d/**/*.toml`，支持子目录递归；固定组名（default/miss/...）。
- 连接器：从 sink 根目录（默认 `$WORK_ROOT/topology/sinks`）向上查找最近的 `connectors/sink.d/*.toml`。

最小示例（业务组）
```toml
version = "2.0"
[sink_group]
name = "/sink/demo"
oml  = ["/oml/example/*"]
parallel = 1

[[sink_group.sinks]]
name = "file_out"
connect = "file_json_sink"   # 连接器 id
params = { file = "demo.json" }
```


基础组示例（default）
```toml
version = "2.0"
[sink_group]
name = "default"

[[sink_group.sinks]]
name = "default_sink"
connect = "file_json_sink"
```

## 组与 sink 字段

`[sink_group]` 上常用这些字段（路由文件对应 `wp-config` 的 `RouteGroup`）：

| 字段 | 说明 |
|------|------|
| `oml` | 通配匹配 OML 输出名。命中 set 名会选中该 set 的全部 item；命中 `set.item` 只选这一项。同一条 WPL 规则可以因此绑到多个组 |
| `rule` | 通配匹配 WPL 规则名，显式把规则绑到本组 |
| `parallel` | 组内并行度。省略或 `0` 在运行时按 1；校验要求 `<= 10` |
| `tags` | 组级标签，用于注入或统计，不参与路由匹配 |
| `wp_meta_disable` | 关闭文本 payload 里的元字段，只能写在组上。当前为 `wp_oml_name`、`wp_event_md5` |
| `expect` | 组级期望：`basis`（`group_input` / `total_input` / `mdl:<name>`）、`window`、`min_samples`、`mode`（`warn` / `error` / `panic`）、`sum_tol`、`others_max` |
| `batch_size` | 业务组批量条数。未写时取内存档位，标准档 256。infra 的 `default` 装载后固定 128，`miss` / `residue` / `error` 固定 1，路由里写的值不会被采用；`monitor` 未写时改为 1 |
| `batch_timeout_ms` | 业务组批量超时（毫秒），默认 300。infra 的 `default` / `miss` / `residue` / `error` 装载时改回 300 |

条件写在单个 sink 上，`[sink_group]` 没有 `filter`。

`[[sink_group.sinks]]` 上：

| 字段 | 说明 |
|------|------|
| `filter` | 表达式文件的路径，按进程当前工作目录打开。运行时读取该文件并求值，结果等于 `filter_expect` 才投递。这里写路径，不写行内表达式。wfusion 侧见 [Sink 按记录分流](../../12-wfusion/01-sink-filter.md) |
| `filter_expect` | 布尔，默认 `true`。设为 `false` 时，条件为假才投递 |
| `drop_when_error` | 发送失败时丢弃本条/本批，而不是写救援文件。默认 `false` |
| `expect` | 覆盖占比：`ratio` + `tol`，或 `min` + `max`，两套不能同时写 |
| `tags` | sink 级标签 |

## OML set 与输出名

单条 OML 模型的输出名就是模型 `name`。`oml` 通配直接对这个名字。

OML set 里每个 `[[item]]` 的输出名是 `{set 名}.{item 名}`。例如 set `web_outputs` 的 item `x`、`y` 变成 `web_outputs.x`、`web_outputs.y`。

- `oml = ["web_outputs"]` 选中该 set 的全部 item
- `oml = ["web_outputs.x"]` 只选 `x`
- 更长的通配优先占有同一个 item

`rule` 是按 WPL 规则名直接绑定。`oml` 则先占有模型，再由模型自己的 rule 反查 WPL 规则。两条路径可以同时存在。
