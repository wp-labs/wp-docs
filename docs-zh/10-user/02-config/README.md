# 配置指南

本文说明 **工程与运行配置怎么写**：`wparse.toml`、sources/sinks route、`wpgen`、日志、语义词典、KnowDB、安全变量。

与 [连接器文档](../05-connectors/index.md) 的分工：

- **本目录**：项目里如何声明 `connect`、可覆盖参数、route / sink_group、变量引用
- **连接器目录**：某个 `type`（如 `mysql`、`kafka`）有哪些参数、默认值与示例

## 推荐阅读顺序

与侧栏一致：

1. [Wparse 运行配置（wparse.toml）](01-wparse.md)
2. [Sources 配置](02-sources.md) · [Sink 配置](03-sinks.md)
3. [Wpgen 配置](04-wpgen.md)
4. [日志配置](05-logging.md)
5. 按需：[语义词典](06-semantic_dict.md) · [KnowDB](07-knowdb_config.md)
6. [安全变量与环境变量](08-variables_and_sec_key.md)

## 相关参考

- Source/Sink 各 type 参数：[连接器管理](../05-connectors/index.md)
- CLI：[wparse 运行时](../01-cli/cli/runtime.md)

## 提示

- 使用 `wproj init --work-root . --mode full` 初始化；KnowDB 骨架用 `wproj model knowdb init`
- 改配置后可 `wproj check`；改处理链路后用 `wparse batch` 对照输出
- 密码、Token 等放 `sec_key.toml` 或外部变量，不要明文写进 route / connector
