# OML 对象模型语言

OML（Object Modeling Language）用于对 WPL 解析后的结构化记录做字段提取、聚合、匹配、计算和富化。

> 本目录按 `wp-motor` v1.47.0（`wp-oml`）的解析实现整理。当前脱敏管道算子包括 `mask`、`mask_text`、`hash`、`tokenize` 和 `remove`。

---

## 阅读顺序

| 场景 | 建议文档 |
|------|---------|
| 先快速上手 | [快速开始](./01-quickstart.md) |
| 理解读取语义、类型和批量模式 | [核心概念](./02-core-concepts.md) |
| 按任务找示例 | [实战指南](./03-practical-guide.md) |
| 查当前实现支持的函数 | [函数参考](./04-functions-reference.md) |
| 看完整语法边界 | [语法参考](./06-grammar-reference.md) |
| 查专题说明 | [函数专题索引](./functions/function_index.md) |
| 了解接入方式 | [接入说明](./05-integration.md) |

---

## 一个最小示例

```oml
name : nginx_access
rule : /nginx/access_log
---
client_ip : ip = read(client_ip) ;
status : digit = read(status) ;
uri = read(request_uri) ;
event_time : time = Now::time() ;
```

这段 OML 展示了当前实现最核心的几个点：

- 头部必须先声明 `name`
- `rule` 和 `enable` 可选，且顺序不限
- 头部与主体之间必须有一行 `---`
- 主体里至少要有一条聚合语句，且每条都以 `;` 结尾

---

## 当前实现支持什么

- 顶层表达式：`read(...)`、`take(...)`、`fmt(...)`、`calc(...)`、`match ... { ... }`
- 聚合表达式：`object { ... }`、`collect ...`
- 管道表达式：`pipe read(...) | ...`。以标识符开头时可以省略 `pipe`。以 `@` 开头时必须写 `pipe @字段 | ...`。起点除 `read` / `take` / `@字段` 外，还可以是 `object`、`array`、`match`、`fmt`、`collect`、`calc`、`lookup_nocase`、`Now::*`、值字面量、static 符号，以及带默认值的 `read()` / `take()`
- 隐私管道：`mask`、`mask_text`、`hash`、`tokenize`、`remove`（见 [functions/privacy_pipes.md](./functions/privacy_pipes.md)）。`mask` / `hash` 用 `pii_salt`，`tokenize` 用 `pii_key`，从 `.warp_parse/sec_key.toml` 加载，模型里不写密钥
- 查表：`lookup_nocase(...)`
- 内置函数：`Now::time()`、`Now::date()`、`Now::hour()`
- SQL：`select ... from ... where ...`，条件后可写 `order by` / `limit`
- `static { ... }`：仅用于纯常量对象和常量计算
- `[[item]]`：一个 set 内声明多个输出；输出名为 `set.item`

## 当前实现不应当这样写

- 隐私处理使用管道算子 `mask`、`mask_text`、`hash`、`tokenize`、`remove`
- 不要写 `query ...` 作为 SQL 入口，当前入口关键字是 `select`
- 不要引用未在 [函数参考](./04-functions-reference.md) 中列出的函数
- 不要假设 `static` 可以执行 `read/take/match/pipe/sql`

---

## 常用文档入口

| 目标 | 文档 |
|------|------|
| 学 `read` / `take` / `option` / `keys` | [核心概念](./02-core-concepts.md) |
| 看 `calc(...)`、`lookup_nocase(...)`、`Now::*` | [函数参考](./04-functions-reference.md) |
| 看 `match` 条件函数 | [`match` 条件函数](./functions/match_functions.md) |
| 看隐私管道 | [隐私管道](./functions/privacy_pipes.md) |
| 看 `static` 的限制 | [`static` 块](./functions/static_blocks.md) |
| 看 EBNF 风格语法摘要 | [语法参考](./06-grammar-reference.md) |
