# File Source

本文档详细介绍如何配置和使用 Warp Parse 系统的文件数据源。

## 概述

文件源用于从本地文件系统读取数据，支持多种编码格式；路径配置采用 `base + file`，其中仅 `file` 支持通配符。

## 连接器定义

### 基础文件连接器

```toml
# 生成文件名：connectors/source.d/{nn}-file_src.toml
[[connectors]]
id = "file_src"
type = "file"
allow_override = ["base", "file", "encode", "data_format"]

[connectors.params]
base = "./data/in_dat"
file = "gen.dat"
encode = "text"
data_format = "ndjson"
```

## 支持的参数

### 路径配置


#### base + file 组合（唯一支持的路径方式）
```toml
[[sources]]
key = "file_composed"
connect = "file_src"

[sources.params]
base = "/var/log"
file = "access.log"
```

> `path` 参数不再支持；请统一使用 `base + file`。
>
> `base` 仅表示目录前缀，不支持通配符。
>
> `file` 支持通配符（如 `app-*.log`）。

#### instances（多实例并行读取）

内置 `file_src` 的 `allow_override` **不包含** `instances`。只有连接器白名单里写了 `instances`，源实例才能覆盖它；否则该键会被拒绝。解析时缺省为 1，若出现在已合并的参数里则夹到 `1..=32`。

`data_format` 为 `arrow_ipc` 或 `arrow_framed` 时按整文件读取，不做行切分，`instances` 不生效。

```toml
# 自建连接器需把 instances 放进 allow_override 后，源实例才能写：
[sources.params]
instances = 4
```

> 当 `instances > 1` 且 `data_format = "ndjson"` 时，文件按行边界切成多段并行读。
>
> **多实例命名规则**：当 `instances > 1` 时，每个实例的 key 是源配置的 `key` 加 `-1`、`-2`（例如 key 为 `access` 时得到 `access-1`、`access-2`）。

#### data_format

| 值 | 行为 |
|----|------|
| `ndjson` | 默认。按行读取文本（仍受 `encode` 影响） |
| `arrow_ipc` | 整文件 Arrow IPC Stream |
| `arrow_framed` | 整文件带 tag 的 Arrow 帧 |

未知值会在校验阶段失败。

### 编码格式

#### text 编码（默认）
```toml
[sources.params]
encode = "text"
```

## 配置示例

### 基础文件读取
```toml
# wpsrc.toml
[[sources]]
enable = true
key = "access_log"
connect = "file_src"

[sources.params]
base = "/var/log/nginx"
file = "access.log"
```

### 多文件源配置
```toml
# wpsrc.toml
[[sources]]
enable = true
key = "nginx_access"
connect = "file_src"

[sources.params]
base = "/var/log/nginx"
file = "access.log"

[[sources]]
enable = true
key = "nginx_error"
connect = "file_src"

[sources.params]
base = "/var/log/nginx"
file = "error.log"
```

### 通配符顺序读取
```toml
# wpsrc.toml
[[sources]]
enable = true
key = "nginx_shards"
connect = "file_src"

[sources.params]
base = "/var/log/nginx"
file = "access-*.log"
```

> 当 `file` 使用通配符时：
>
> - 启动时一次性展开匹配文件
> - 不会递增发现新文件
> - 按文件名排序后逐个文件推进
> - 若 `instances = 1`，单个文件内部保持原始行顺序
> - 若 `instances > 1`，单个文件会按行边界切段并行读取，因此不保证该文件的全局行顺序

### 不同编码格式
```toml
# Base64 编码的文件
[[sources]]
key = "base64_data"
connect = "file_src"

[sources.params]
base = "./data"
file = "encoded.b64"
encode = "base64"

# 十六进制编码的文件
[[sources]]
key = "hex_data"
connect = "file_src"

[sources.params]
base = "./data"
file = "encoded.hex"
encode = "hex"
```


## 数据处理特性

### 1. 逐行读取
文件源采用逐行读取模式，每行作为独立的数据包处理。

### 2. 编码处理
- **text**: 直接读取文本内容


示例：
```json
{
  "data": "原始日志内容",
  "tags": {
    "access_source": "/var/log/nginx/access.log",
    "env": "production"
  }
}
```

## 相关文档

- [源配置基础](./01-sources_basics.md)
- [连接器管理](../index.md)
