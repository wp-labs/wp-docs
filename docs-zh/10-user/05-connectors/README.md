# 连接器管理

本文档介绍 Warp Parse 中连接器（Connectors）的定义、结构和各 **type** 的参数示例。

与 [配置指南](../02-config/index.md) 的分工：

- **配置指南**：工程 / route / `wparse.toml` 里如何引用 `connect`、覆盖参数
- **本文**：`source.d` / `sink.d` 里各连接器 type 的字段含义与样例

## 连接器概念

### 什么是连接器
连接器是数据源和数据输出的配置模板，定义了特定类型连接器的默认参数和行为。通过将连接器定义与实例配置分离，实现了配置的复用和统一管理。

### 连接器的作用
1. **配置复用**: 多个源可以引用同一个连接器
2. **参数标准化**: 统一同类数据源的配置规范
3. **权限控制**: 通过 `allow_override` 控制可覆盖的参数
4. **版本管理**: 便于连接器配置的版本控制

## 连接器定义结构

### 基础结构
```toml
# connectors/source.d/{nn}-{id}.toml
[[connectors]]
id = "unique_connector_id"
type = "connector_type"
allow_override = ["param1", "param2", "param3"]

[connectors.params]
param1 = "default_value1"
param2 = "default_value2"
param3 = "default_value3"
```

### 字段说明

#### id (必需)
- 连接器的唯一标识符
- 在源配置中通过 `connect` 字段引用
- 命名规范：sources 连接器以 `_src` 结尾（如 `file_src`），sinks 连接器以 `_sink` 结尾（如 `file_json_sink`）

#### type (必需)
- 连接器类型，决定使用哪种数据源/输出实现
- Sources 支持的类型包括 `file`、`syslog`、`tcp`、`kafka`、`mysql`、`postgres`、`count`、`http`。
- Sinks 支持的类型包括 `file`、`syslog`、`tcp`、`udp`、`blackhole`、`kafka`、`mysql`、`postgres`、`count`、`http`、`clickhouse`、`elasticsearch`、`prometheus`、`doris`、`victorialogs`、`victoriametrics`。Arrow 输出使用 `file`/`tcp` 类型并设置 `protocol = "arrow"`；实际可用类型还取决于构建特性。

#### allow_override (可选)
- 允许源/sink 配置覆盖的参数列表
- 为空时表示不允许覆盖任何参数
- 提供配置灵活性，同时保证安全性

#### params (可选)
- 连接器的默认参数配置；省略时不设置默认参数
- 被 `allow_override` 包含的参数可以在实例配置中覆盖

## 目录结构

项目初始化时，已注册的内置连接器会各写一份模板。`source.d` 与 `sink.d` 分别按连接器 id 排序，文件名为 `{nn}-{id}.toml`（`nn` 是该目录内的序号）。序号随注册集合变化，下文用连接器 id 标识，不把某一份序号当成固定路径。

```
connectors/
├── source.d/    # 源连接器，例如 {nn}-file_src.toml、{nn}-kafka_src.toml
└── sink.d/      # 输出连接器，例如 {nn}-file_json_sink.toml、{nn}-kafka_sink.toml
```

`tcp_arrow_sink`、`file_arrow_sink` 同样来自内置定义，初始化时会生成对应的 `{nn}-{id}.toml`。

内置 `syslog_src` / `syslog_sink` 同时支持 UDP 与 TCP：同一个连接器 id，用 `protocol = "udp"` 或 `protocol = "tcp"` 切换。需要两套默认协议时，可以另写预设文件，类型仍是 `syslog`。

## 连接器类型

### Source 连接器

#### File 连接器
```toml
# connectors/source.d/{nn}-file_src.toml
[[connectors]]
id = "file_src"
type = "file"
allow_override = ["base", "file", "encode", "data_format"]

[connectors.params]
base = "./data/in_dat"
file = "gen.dat"
encode = "text"
```

File Source 使用 `base`、`file` 和 `encode` 配置输入文件；`encode` 支持 `text`、`base64`、`hex`。内置 `file_src` 的白名单不含 `instances`，源实例不能直接改并行度，除非自建连接器把它加进 `allow_override`。

#### Kafka 连接器
```toml
# connectors/source.d/{nn}-kafka_src.toml
[[connectors]]
id = "kafka_src"
type = "kafka"
allow_override = [
  "brokers", "topic", "group_id", "config",
  "data_format", "batch_size", "batch_timeout_ms", "batch_max_bytes"
]

[connectors.params]
brokers = "localhost:9092"
topic = "wp_events"
group_id = "wp_events_group"
config = ["auto.offset.reset=latest", "enable.auto.commit=true"]
data_format = "ndjson"
```

`config` 使用 librdkafka 点号键。`topic` 可以是逗号分隔字符串或字符串数组。
> Kafka Source 已由 `wp-connectors v0.27.0` 实现。启用相应构建特性后可使用。

#### Syslog 连接器
内置 id 是 `syslog_src`，UDP / TCP 都支持；用 `protocol` 切换。

```toml
[[connectors]]
id = "syslog_src"
type = "syslog"
allow_override = [
  "addr", "port", "protocol",
  "tcp_recv_bytes", "udp_recv_buffer",
  "header_mode", "fast_strip", "instances"
]

[connectors.params]
addr = "0.0.0.0"
port = 514
protocol = "udp"
header_mode = "skip"
tcp_recv_bytes = 10485760
udp_recv_buffer = 8388608
fast_strip = false
instances = 1
```

`header_mode` 为 `raw`、`skip`、`tag`（别名 `keep`、`strip`、`parse`）。`instances` 只对 TCP 有效，范围 1–16。

#### TCP 连接器
```toml
# connectors/source.d/{nn}-tcp_src.toml
[[connectors]]
id = "tcp_src"
type = "tcp"
allow_override = [
  "addr", "port", "framing", "tcp_recv_bytes", "instances",
  "data_format", "tls", "compression", "encryption"
]

[connectors.params]
addr = "0.0.0.0"
port = 9000
framing = "auto"
tcp_recv_bytes = 256000
instances = 1
```

`framing` 支持 `auto`、`line`、`len`（`length` 是 `len` 的别名）。`auto` 自动识别长度前缀或按行分帧。`instances` 范围为 1–16。

### Sink 连接器

#### File 连接器
```toml
# connectors/sink.d/{nn}-file_json_sink.toml
[[connectors]]
id = "file_json_sink"
type = "file"
allow_override = [
  "base", "file", "sync", "max_size", "max_rolls", "roll_compress",
  "protocol", "compression", "encryption"
]

[connectors.params]
fmt = "json"
base = "./data/out_dat"
file = "default.json"
sync = false
```

#### Syslog 连接器
内置 id 是 `syslog_sink`，UDP / TCP 都支持。未写 `app_name` 时用 sink 的 `name`。

```toml
[[connectors]]
id = "syslog_sink"
type = "syslog"
allow_override = ["addr", "port", "protocol", "app_name"]

[connectors.params]
addr = "127.0.0.1"
port = 1514
protocol = "udp"   # 或 "tcp"
```

#### TCP 连接器
```toml
# connectors/sink.d/{nn}-tcp_sink.toml
[[connectors]]
id = "tcp_sink"
type = "tcp"
allow_override = [
  "addr", "port", "framing", "protocol",
  "max_connection_age_secs", "tls", "compression", "encryption"
]

[connectors.params]
addr = "127.0.0.1"
port = 9000
framing = "line"
```

#### TCP Arrow 连接器
```toml
[[connectors]]
id = "tcp_arrow_sink"
type = "tcp"
allow_override = [
  "addr", "port", "protocol", "data_format", "tag",
  "tls", "compression", "encryption"
]

[connectors.params]
addr = "127.0.0.1"
port = 9000
protocol = "arrow"
data_format = "arrow_ipc"
```

## 连接器最佳实践

### 1. 参数覆盖设计
```toml
# ✅ 好的设计：明确的覆盖权限
[[connectors]]
id = "file_main"
type = "file"
allow_override = ["base", "file", "sync"]

# ❌ 避免：过度开放覆盖权限
[[connectors]]
id = "file_too_open"
type = "file"
allow_override = ["*"]  # 不支持且不安全
```

### 2. 默认值设置
```toml
# ✅ 好的设计：合理的默认值
[[connectors]]
id = "syslog_secure"
type = "syslog"
allow_override = ["addr", "port", "protocol"]

[connectors.params]
addr = "127.0.0.1"    # 安全的默认地址
port = 1514           # 非特权端口
protocol = "tcp"      # 可靠的协议
```

## 文档索引

### Sources

- [Sources 配置指南](./01-sources/index.md)（各 type 参数与示例）

### Sinks（按类别）

完整分类表见 [Sinks 配置指南](./02-sinks/index.md)：

- **基础与路由**：Sink 基础 · defaults · 路由
- **消息与日志通道**：file / syslog / tcp / udp / kafka / http / victorialogs
- **数据库与检索**：mysql / postgres / doris / clickhouse / elasticsearch / dmdb
- **指标与可观测**：prometheus / victoriametrics
- **文件 / Arrow / 测试**：arrow ipc·file · count · blackhole

### 配置层

- [配置指南](../02-config/index.md) — 工程里如何声明 `connect` 与 route
