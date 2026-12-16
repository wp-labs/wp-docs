# WarpFusion 与 WFL 语言

本目录收录 WarpFusion / WFL 的用户文档，对齐当前 warp-fusion **`0.20.1-alpha`**（引擎 wp-reactor **v2.17.1**）。

完整安装、Schema、WFG、Admin 仍以 **warp-fusion** 仓库的 `docs/useage/` 为准，这里不重复。

## 语言（语法 / 函数）

| 文档 | 内容 |
|------|------|
| [WFL 语法参考](./04-wfl-syntax.md) | 规则骨架、`match`/`seq`/`any`/`on each`/`stats`、`|>`/`join`/`conv`/`limits`、文件级声明、表达式与生命周期 |
| [WFL 函数参考](./05-wfl-functions.md) | 内置函数索引（聚合、字符串、哈希、数值、时间、集合等） |

## 近期能力补丁

| 文档 | 版本 | 内容 |
|------|------|------|
| [Sink 按记录分流](./01-sink-filter.md) | 0.18.0 / 0.18.1 | sink `filter` / `.cond` 注释（**不是** WFL） |
| [severity 与生命周期](./02-severity-lifecycle.md) | 0.14–0.16 | 值分档与生命周期字段、wfgen 对拍 |
| [`wfl explain`](./03-wfl-explain.md) | 0.20.1-alpha | `wfl explain` 命令参数与 resolve / severity 渲染 |

## 与 WarpParse 的边界

- 解析与抽取：见 [WPL](../03-wpl/index.md) / [OML](../04-oml/index.md)
- Sink 路由与 `filter` 通用语义：见 [Sinks 路由](../05-connectors/02-sinks/02-routing.md)；本目录 [01-sink-filter.md](./01-sink-filter.md) 写 wfusion 侧用法
