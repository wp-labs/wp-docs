# Sources配置

## 概览

Source（源）是 warp-parse 系统中负责数据输入的组件，支持多种数据源和协议。采用统一的连接器架构，提供灵活的数据接入能力。

### 定位与目录
- **配置文件**：`$WORK_ROOT/topology/sources/wpsrc.toml`
- **Source 配置目录**：由 `wparse.toml` 的 `[topology].sources` 指定，默认 `./topology/sources`（相对 `$WORK_ROOT`）

- **连接器定义**：从上述 Source 配置目录开始，逐级向父目录查找，使用找到的第一个 `connectors/source.d/`（其下 `*.toml`）；常见落点是 `$WORK_ROOT/connectors/source.d/`

### 核心概念
- **连接器**：可复用的输入连接定义，包含 `id/type/params/allow_override`
- **参数覆写**：通过白名单机制安全覆写连接器参数
- **标签系统**：支持为数据源添加标签，便于路由和过滤

## 支持的 Source 类型

### 内置 Source
- **file**：本地文件输入。启动时按 `base` + `file` 读取到 EOF，通配符只在启动时展开一次，不跟踪新文件
- **syslog**：Syslog 协议输入（UDP/TCP）
- **tcp**：协议输入

### 扩展 Source
社区构建（`wp-connectors`）还会注册：
- **kafka**：Apache Kafka 消息队列输入
- **http**：HTTP 接收
- **mysql** / **postgres**：表读取
- **count**：本地测试事件

## 配置规则

### 基本规则
- 仅支持 `[[sources]] + connect/params` 格式
- 覆写键必须 ∈ connector `allow_override` 白名单；超出即报错
- `enable` 字段控制是否启用（默认 true）
- `tags` 字段支持添加数据源标签

### 配置结构
```toml
[[sources]]
key = "source_identifier"           # 源的唯一标识
connect = "connector_id"            # 引用的连接器 ID
enable = true                       # 是否启用（可选，默认 true）
tags = ["source:tag1", "type:log"]  # 标签（可选）
params = {}                         # 参数覆写（可选，按连接器填写）
```

### 变量化示例
```toml
[[sources]]
key = "access_${ENV}"
connect = "file_src_${ENV}"
tags = ["env:${ENV}", "team:${TEAM}"]

[sources.params]
base = "${WORK_ROOT}/logs"
file = "${ACCESS_FILE}"
encode = "text"
```

说明：
- `key`、`connect`、`tags` 以及 `params` 中的字符串字段，都适合做 `${VAR}` 变量化
- 若值属于密码、Token、连接串等敏感信息，建议放入 `SEC_` 变量，而不是直接写明文
- 变量来源与 `sec_key.toml` 约定见：[配置变量与安全字典（`${VAR}` / `sec_key.toml`）](08-variables_and_sec_key.md)

## 配置示例

### 最小示例
```toml
[[sources]]
key = "file_1"
connect = "file_src"
params = { base = "data/in_dat", file = "gen.dat" }
```

### 文件输入示例
```toml
# topology/sources/wpsrc.toml
[[sources]]
key = "access_log"
connect = "file_src"
tags = ["type:access", "env:prod"]

[sources.params]
base = "./logs"
file = "access.log"
encode = "text"
```

### Syslog 输入示例
```toml

# topology/sources/wpsrc.toml
[[sources]]
key = "syslog_udp"
connect = "syslog_src"
tags = ["protocol:syslog", "transport:udp"]

[sources.params]
protocol = "udp"
port = 1514
header_mode = "tag"
```



### TCP 输入示例（通用 TCP 行/长度分帧）
```toml

# topology/sources/wpsrc.toml
[[sources]]
key = "tcp_in"
connect = "tcp_src"
enable = true

[sources.params]
port = 19000
framing = "auto"
```
