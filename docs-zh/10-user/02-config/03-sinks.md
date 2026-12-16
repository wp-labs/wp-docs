# Sink 配置


## 目录与文件组织
- sink_root：用例内通常为 `<case>/sink`
  - business.d/**/*.toml：业务组路由（场景输出，支持子目录）
  - infra.d/**/*.toml：基础组路由（default/miss/residue/error/monitor，支持子目录）。组名必须是这五个之一；`intercept` 已从运行时移除，写成该名字会被忽略
  - defaults.toml：默认组级期望 [defaults.expect]

- connectors/sink.d/*.toml：连接器定义（loader 自 sink_root 向上查找最近的该目录）


## 路由文件格式
- 顶层
  - version（可选）
  - sink_group
    - name：组名（字符串）
    - oml / rule：推荐扁平写法；均可为字符串或字符串数组；用于匹配模型或规则。
    - expect：可选，组级期望（覆盖 defaults）
    - sinks：数组，每项为单个 sink 定义
- 单个 sink 字段
  - name：该 sink 的名称（组内唯一）；未提供则按 [index] 回退
  - connect：引用连接器 id（兼容读取 `use`/`connector`）
  - params：对连接器默认参数的白名单覆盖（keys 必须在连接器 allow_override 列表中）
  - expect：可选，单 sink 期望（仅 ratio/tol/min/max，互斥关系：ratio/tol 与 min/max 不可混用）
  - filter：可选，条件表达式文件的路径（不写行内表达式）。求值结果等于 `filter_expect`（默认 `true`）才写入该 sink；不相等则跳过该 sink

## 变量化示例

```toml
version = "2.0"

[sink_group]
name = "mysql_${ENV}"
oml = ["*"]

[[sink_group.sinks]]
name = "writer"
connect = "mysql_sink"
tags = ["env:${ENV}"]

[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_${ENV}"
```

说明：
- route 名、sink 名、tags 以及 `params` 中的字符串都可以按 `${VAR}` 变量化
- 对账号、密码、DSN、Token 这类字段，优先使用 `SEC_` 变量
- 变量来源与 `sec_key.toml` 约定见：[配置变量与安全字典（`${VAR}` / `sec_key.toml`）](08-variables_and_sec_key.md)

## 配置示例：
### 基础组
```toml
version = "2.0"
[sink_group]
name = "default"

[[sink_group.sinks]]
name = "default_sink"
connect = "file_kv_sink"
params = { base = "./out", file = "default.dat" }
```

### 业务组（filter）
```toml
version = "2.0"

[sink_group]
name = "/sink/filter"
oml  = ["/oml/sh*"]

[[sink_group.sinks]]
name = "all"
connect = "file_kv_sink"
params = { base = "./out/sink", file = "all.dat" }

[[sink_group.sinks]]
name = "safe"
connect = "file_kv_sink"
filter = "./sink/business.d/filter.conf"   # 表达式为 true 时写入 safe
params = { base = "./out/sink", file = "safe.dat" }
```


## 说明
- 标识规则
  - 组名：sink_group.name（例如 /sink/example/simple）
  - sink 名：name（组内唯一；未显式提供时按索引回退为 [0]/[1]/…）
- 过滤语义（filter）
  - `filter` 是该 sink 的投递条件：读取表达式文件，求值结果等于 `filter_expect`（默认 `true`）才写入这个 sink
  - 结果不相等时只跳过该 sink，不转发到 intercept（该基础组已移除）
  - 每个 sink 可独立设置 filter；与 expect 相互独立
  - `[sink_group]` 上不能写 `filter`，未知字段会在加载路由时失败




## 校验提示
- 分母决定：
  - basis = total_input：总输入
  - basis = group_input：该组各 sink 行数之和（或 stats 中该组输入）
  - `basis = "mdl:<name>"`：按指定模型名。`basis = "model"` 无法通过配置解析。当前离线校验仍用该组各 sink 行数之和做分母，不按模型名拆分
- min_samples：当分母为 0 或小于该值时，组校验被忽略（打印提示，不 fail）
- 路由文件没有独立的 `fmt` 字段。输出格式来自连接器参数；内置 file sink 的 `fmt` 不在 `allow_override` 里，路由 `params` 不能改它。要换格式：换对应内置 id（如 `file_json_sink` / `file_kv_sink`），或在 `connectors/sink.d/*.toml` 再写一份连接器配置（新 `id`，`type = "file"`，把目标 `fmt` 写进 `[connectors.params]`）。详见 [File Sink](../05-connectors/02-sinks/12-file_sink.md)。

## 常见排错
- 连接器未找到：检查 connectors/sink.d 是否存在对应 id；运行 `wproj model sinks` 查看汇组和路由配置
- 覆盖参数不生效：检查 allow_override 白名单
- 遇到 `${VAR}` 未替换：先检查上层程序是否已注入变量字典，再检查变量名拼写和 `sec_key.toml` / 环境变量内容
- filter 未生效：
  - 路径按进程当前工作目录打开，不相对路由文件所在目录
  - 日志中会打印“found path / not found filter …”
  - 表达式由 `WarpConditionParser` 解析；可先用简单表达式试验
