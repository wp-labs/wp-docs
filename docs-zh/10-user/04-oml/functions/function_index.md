# OML 函数索引

本目录收录的是 OML 中几个需要单独展开说明的表达式和专题页面。完整函数列表请以 [函数参考](../04-functions-reference.md) 为准。

## 表达式与专题

| 名称 | 说明 |
|------|------|
| [`calc(...)`](./calc.md) | 显式数值表达式，支持 `+ - * / %` 与 `abs/round/floor/ceil` |
| [`lookup_nocase(...)`](./lookup_nocase.md) | 基于 `static object` 的忽略大小写查表 |
| [`match` 条件函数](./match_functions.md) | `starts_with`、`iequals_any` 等 `match` 条件能力 |
| [`map_to(...)`](./map_to.md) | 管道中的常量映射 |
| [`starts_with(...)`](./starts_with.md) | 管道前缀判断 |
| [`extract_main_word`](./extract_main_word.md) | 文本主词提取 |
| [`extract_subject_object`](./extract_subject_object.md) | 文本主客体结构提取 |
| [`static { ... }`](./static_blocks.md) | 静态常量块、可用表达式与限制 |
| [隐私管道](./privacy_pipes.md) | `mask` / `mask_text` / `hash` / `tokenize` / `remove`；密钥来自 `.warp_parse/sec_key.toml` |

## 当前实现中的函数边界

- 内置函数当前只有 `Now::time()`、`Now::date()`、`Now::hour()`
- 顶层内置表达式包括 `calc(...)`、`match ... { ... }`、`lookup_nocase(...)`、`fmt(...)`、`object { ... }`、`collect ...`、`select ... where ... ;`
- 管道函数集合以 [函数参考](../04-functions-reference.md) 中列出的解析器实际支持项为准
- 隐私能力是管道算子 `mask`、`mask_text`、`hash`、`tokenize`、`remove`，参数见 [隐私管道](./privacy_pipes.md)
- `sxf_get(...)`、`query ...` 不属于当前 `wp-oml` 解析实现
