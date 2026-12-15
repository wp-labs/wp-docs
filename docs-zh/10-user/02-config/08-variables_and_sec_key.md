# 安全变量与环境变量

本文面向配置使用者，说明两类变量的实际用法：
- 环境变量：用于环境名、目录、文件名、地址等非敏感值
- 安全变量：用于密码、Token、连接串等敏感值

在配置中，这两类变量都使用同一种引用方式：

```text
${VAR_NAME}
```

如果变量不存在，也可以写缺省值：

```text
${VAR_NAME:default_value}
```

## 先记结论

- 非安全变量：默认从当前 shell 环境读取
- 安全变量：默认从 `sec_key.toml` 读取
- 配置文件中的写法统一是 `${...}`
- 敏感值不要直接写在 `wpsrc.toml`、sink route、connector 配置里

## 环境变量怎么用

环境变量适合保存这些信息：
- 环境名，例如 `dev`、`test`、`prod`
- 普通目录路径
- 输出文件名
- 普通地址、端口、标签后缀

先在 shell 中设置：

```bash
export ENV=prod
export WORK_ROOT=/opt/wp
export OUTPUT_FILE=out.dat
export SRC_ADDR=127.0.0.1
```

然后在配置中引用：

```toml
[log_conf.file]
path = "${WORK_ROOT}/data/logs"

[[sources]]
key = "tcp_${ENV}"
connect = "tcp_src"
params = { addr = "${SRC_ADDR}", port = 19000 }

[output]
name = "gen_${ENV}"
params = { file = "${OUTPUT_FILE}" }
```

## 安全变量怎么用

安全变量适合保存这些信息：
- 数据库密码
- API Token
- Access Key / Secret Key
- 其他不宜明文出现在业务配置里的值

MySQL sink 的 `endpoint` 必须是 `host:port`（例如 `127.0.0.1:3306`），不要写成 `mysql://...`。密码放安全变量；地址也可以放安全变量，但格式仍须是 `host:port`。

### 文件位置

如果使用 `warp-parse` 现成 CLI，会先选定一个 `.warp_parse` **目录**，再读其中的 `sec_key.toml`：

1. 当前工作目录下存在 `./.warp_parse/` 目录时，只用这个目录（即使里面还没有 `sec_key.toml`）
2. 仅当 cwd 下**没有** `./.warp_parse/` 目录时，才改用 `$HOME/.warp_parse/`

选定目录后，若其中没有 `sec_key.toml`，会得到空字典，**不会**再去读另一处的同名文件。

最常见的项目内写法是：

```text
./.warp_parse/sec_key.toml
```

### 文件内容

`sec_key.toml` 使用普通 TOML 键值对，例如：

```toml
mysql_endpoint = "127.0.0.1:3306"
mysql_password = "replace-me"
api_token = "replace-me"
```

在配置字段中引用这些安全变量，例如：

```toml
endpoint = "${SEC_MYSQL_ENDPOINT}"
password = "${SEC_MYSQL_PASSWORD}"
token = "${SEC_API_TOKEN}"
```

### 配置示例

```toml
[[sink_group.sinks]]
connect = "mysql_sink"

[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_prod"
```

密码一般写在连接器 `[connectors.params]`（`password` 默认不在 sink 的 `allow_override` 里），例如：

```toml
[connectors.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
password = "${SEC_MYSQL_PASSWORD}"
```

## 环境变量与安全变量的关系

两者可以同时使用。

例如：

```toml
[[sink_group.sinks]]
connect = "mysql_sink"

[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_${ENV}"
```

这里：
- `${SEC_MYSQL_ENDPOINT}` 来自 `sec_key.toml`
- `${ENV}` 来自 shell 环境变量

## 变量不存在时会怎样

`${VAR}`：
- 如果变量存在，就替换
- 如果变量不存在，就保持原样

`${VAR:default}`：
- 如果变量存在，就使用变量值
- 如果变量不存在，就使用 `default`

示例：

```toml
path = "${WORK_ROOT:/tmp/wp}/data/logs"
```

如果没有设置 `WORK_ROOT`，最终会使用 `/tmp/wp/data/logs`。

## 推荐做法

- 普通值放环境变量，例如 `ENV`、`WORK_ROOT`、`OUTPUT_FILE`
- 敏感值放 `sec_key.toml`
- MySQL `endpoint` 统一写成 `127.0.0.1:3306` 这种 `host:port`
- 在配置里统一通过 `${...}` 引用
- 把 `.warp_parse/sec_key.toml` 加入 `.gitignore`
- 控制 `sec_key.toml` 文件权限，避免其他用户读取

## 不推荐做法

- 把密码、Token 直接写进配置文件
- 把 `endpoint` 写成 `mysql://user:pass@host:port/db`（MySQL sink 不接受该格式）
- 把敏感值放进 `tags`、`name`、`id` 这类容易出现在日志和诊断输出的位置

`sec_key.toml` 中的键名会统一转换为大写，并自动补上 `SEC_` 前缀；已经带有此前缀的键不会重复添加。本文示例使用 `mysql_endpoint`，在配置中引用为 `${SEC_MYSQL_ENDPOINT}`。

## 常见示例

### 示例 1：日志目录使用环境变量

```bash
export WORK_ROOT=/srv/wp
```

```toml
[log_conf.file]
path = "${WORK_ROOT}/data/logs"
```

### 示例 2：MySQL 地址与密码使用安全变量

`./.warp_parse/sec_key.toml`

```toml
mysql_endpoint = "127.0.0.1:3306"
mysql_password = "replace-me"
```

业务 route（地址可按 `allow_override` 覆盖）：

```toml
[[sink_group.sinks]]
connect = "mysql_sink"

[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_prod"
```

连接器侧放密码：

```toml
[connectors.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
password = "${SEC_MYSQL_PASSWORD}"
```

### 示例 3：环境变量与安全变量混用

```bash
export ENV=prod
```

`./.warp_parse/sec_key.toml`

```toml
mysql_endpoint = "127.0.0.1:3306"
mysql_password = "replace-me"
```

配置：

```toml
[sink_group.sinks.params]
endpoint = "${SEC_MYSQL_ENDPOINT}"
table = "nginx_${ENV}"
```

## 排错建议

- `${ENV}` 没替换：
  - 检查当前 shell 是否已 `export ENV=...`
  - 检查是不是在同一个终端里启动程序
- `${SEC_MYSQL_ENDPOINT}` 没替换：
  - 检查 `./.warp_parse/sec_key.toml` 是否存在
  - 检查当前工作目录是否正确
  - 确认文件中存在 `mysql_endpoint` 或 `SEC_MYSQL_ENDPOINT` 对应的键值
- MySQL 连不上且报地址格式错误：
  - 确认 `endpoint` 是 `127.0.0.1:3306`，不是 `mysql://...`
- 想确认 fallback：
  - 回退看的是 **目录** `./.warp_parse` 是否存在，不是文件是否存在
  - 若项目里已经有空的 `./.warp_parse/`，不会再读 `$HOME/.warp_parse/sec_key.toml`；把密钥文件放进项目目录，或删掉空目录后再依赖 HOME
