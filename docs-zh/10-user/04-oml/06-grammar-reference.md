# OML 语法参考

本文档按 `wp-motor/crates/wp-oml/src/parser` 的当前实现整理 OML 语法。它是接近 EBNF 的实现摘要，不是脱离源码的“理想化 DSL 设计稿”。

> 重点边界：
> - 隐私处理使用管道算子 `mask` / `mask_text` / `hash` / `tokenize` / `remove`
> - 当前 SQL 入口关键字是 `select`
> - 当前没有 `query ...` 主语法
> - `static` 只支持纯常量表达式

---

## EBNF 约定

- `|`：选择
- `[ ... ]`：可选
- `{ ... }`：重复 0 次或多次
- `(...)`：分组
- 字面量关键字直接写成字符串

---

## 注释

`CommentParser::ignore_comment`（`wp-primitives`，由 `wp-oml` 的 `code.rs` 调用）只在扫描点识别注释：先吃掉空白，再只剥离此时以 `//` 或 `/*` 开头的注释。扫描点出现在文件开头，以及上一行代码被取走之后。`//` 吃到行尾，`/* */` 可以跨行。因此通常只有独占一行（前面可以有空白）的注释会被去掉：

```oml
// 顶层注释
name : demo_alert
rule : /demo/log
---
field1 = read(f1) ;
```

注意：

- 赋值行中间或行尾的 `//` 不会被剥掉，会留在代码里导致解析失败。注释要单独写成一行 `// ...`。
- `#` 不是 OML 注释。
- `[[item]]` 这一行是例外：item 头解析会把行尾的 `//` 或 `#` 一直消费到行尾。

---

## 顶层结构

```ebnf
oml               = name_decl, { head_decl }, sep_line,
                    { static_block }, body ;

body              = item_section, { item_section }
                  | aggregate_item, { aggregate_item }, [ sep_line ] ;

item_section      = "[[", item_key, "]]", aggregate_item, { aggregate_item } ;
item_key          = ? [A-Za-z0-9_-/]+ ? ;       (* 可含 '-' '/'，不得含 '.' *)

name_decl         = "name", ":", set_name ;
set_name          = ? [A-Za-z0-9_/-]+ ? ;       (* 不得含 '.' *)
head_decl         = enable_decl | rule_decl ;
enable_decl       = "enable", ":", ("true" | "false") ;
rule_decl         = "rule", ":", rule_path, { rule_path } ;
rule_path         = path_with_wildcard ;
sep_line          = "---" ;

static_block      = "static", "{", static_item, { static_item }, "}" ;
static_item       = target, "=", static_expr, ";" ;

aggregate_item    = target_list, "=", eval_expr, ";" ;
target_list       = target, { ",", target } ;
target            = target_name, [ ":", data_type ] ;
target_name       = wild_key | "_" ;
```

## 顶层说明

- `name` 必填，且必须是第一项
- `rule` 与 `enable` 都是可选的，顺序不限
- `rule` 后面可以跟多个规则路径
- `---` 是头部和主体之间的强制分隔线
- `static` 必须位于 `---` 之后、普通聚合语句或 `[[item]]` 之前
- 老格式：主体至少要有一条聚合语句，结尾允许额外出现一个 `---`
- 新格式：每个 `[[item_key]]` 至少包含一条聚合语句；item 之间不能用 `---` 分隔
- set 名与 `[[key]]` 都不能含 `.`。`.` 只留给 `set.item` 限定名。item key 可以含 `-` 和 `/`
- `---` 之后、`[[item]]` 之前的 `static { ... }` 写入该 set 的每个输出，各 item 共享同一份头部静态字段
- 有 `[[item]]` 时，每个 item 产出一份输出，输出名为 `set_name.item_key`；没有 `[[item]]` 时退化为单个隐式 item（输出名 = set 名）
- 顶层逗号目标里，`read` / `take` 只物化第一个目标。`a, b = read(x)` 不会写入 `b`。一次写出多列，用 `select`。对象字面量里的 `a, b = read()` 会拆成两条成员，各自按自己的名字读取
- `_` 的安全名是 `_`。把它放在逗号列表第一位时，后面的 `read` / `take` 目标不会被求值

---

## 求值表达式

```ebnf
eval_expr         = calc_expr
                  | match_expr
                  | lookup_expr
                  | object_expr
                  | array_expr
                  | pipe_expr
                  | collect_expr
                  | sql_expr
                  | fmt_expr
                  | access_direct_expr
                  | direct_expr
                  | value_expr
                  | builtin_fun
                  | static_ref ;
```

### 直接读取

```ebnf
direct_expr       = read_expr | take_expr ;
read_expr         = "read", "(", [ read_args ], ")", [ default_body ] ;
take_expr         = "take", "(", [ read_args ], ")", [ default_body ] ;

read_args         = read_arg, { ",", read_arg } ;
read_arg          = option_arg | keys_arg | get_arg | json_path ;
option_arg        = "option", ":", "[", key_list, "]" ;
keys_arg          = ("in" | "keys"), ":", "[", key_list, "]" ;
get_arg           = "get", ":", simple_key ;
default_body      = "{", "_", ":", default_expr, [ ";" ], "}" ;
default_expr      = read_expr | take_expr | value_expr | builtin_fun | static_ref ;
```

**说明**

- `read(...)` / `take(...)` 接受的参数键当前只有 `option`、`in`、`keys`、`get` 和 JSON Path
- `in:` 与 `keys:` 在当前实现中语义等价
- `@field` 是 `read(field)` 的语法糖，但它不是独立顶层表达式，只出现在 `fmt`、`pipe`、`calc`、`match` 等需要 `var_get` 的位置

**示例**

```oml
id = read(user_id) ;
uid = read(option:[uid, user_id, id]) ;
metrics = collect read(keys:[cpu_*, mem_*]) ;
name = read(/user/info/name) ;
country = read(country) { _ : chars(CN) } ;
```

### `access_direct(...)`

组合 src/dst 两个 IP 的内外归属得到访问方向，返回 `L2L`/`L2W`/`W2L`/`W2W`。

```ebnf
access_direct_expr = "access_direct", "(", var_get, ",", var_get, ")", [ "|", pipe_item, { "|", pipe_item } ] ;
```

**说明**
- 内/外判定使用内网网段知识（`knowdb.toml` 的 `[intranet_nets]` 节）；`intranet_ip` 的结果是 `LAN` / `WAN`
- src/dst 缺失或非法输出 `Ignore`，可用管道 `| on_fail('unknown')` 提供兜底
- 支持 IPv4 + IPv6；IPv4-mapped IPv6 按 IPv4 判定

**示例**
```oml
direction = access_direct(read(sip), read(dip)) | on_fail('unknown') ;
// 内网→内网: "L2L"；内网→外网: "L2W"；外网→内网: "W2L"；外网→外网: "W2W"
// src/dst 缺失: "unknown"（on_fail 兜底）
```

---

## 值字面量与内置函数

```ebnf
value_expr        = data_type, "(", literal_body, ")" ;
builtin_fun       = "Now::time", "(", ")"
                  | "Now::date", "(", ")"
                  | "Now::hour", "(", ")" ;
static_ref        = ident ;
```

`data_type` 集合（对齐 `tree-sitter-oml`）：

```text
auto, ip, chars, digit, float, time, bool, obj, array,
time_iso, time_3339, time_2822, time_timestamp, time/clf,
url, domain, ip_net, kv, json, base64,
array/<子类型>, time/<子类型>
```

**说明**

- 值字面量的实际类型集合复用 WPL 的 datatype 解析能力
- `obj` 是 OML 特有类型，不在 WPL 类型表中
- `array/<子类型>` 与 `time/<子类型>` 支持斜杠子类型（如 `array/digit`、`time/iso`）
- 当前能直接解析的内置函数只有 `Now::time()`、`Now::date()`、`Now::hour()`
- 裸标识符只在“静态符号引用”场景下作为表达式使用

---

## `fmt(...)`

```ebnf
fmt_expr          = "fmt", "(", string, ",", var_get, { ",", var_get }, ")" ;
var_get           = read_expr | take_expr | "@", ident ;
```

**说明**

- `fmt` 至少要有一个参数
- 格式字符串当前按双引号字符串解析

**示例**

```oml
message = fmt("{host}:{code}", @host, read(status_code)) ;
```

---

## 管道表达式

```ebnf
pipe_expr         = [ "pipe" ], pipe_source, pipe_item, { pipe_item } ;
pipe_source       = var_get
                  | read_or_take_with_default
                  | object_expr
                  | array_expr
                  | match_expr
                  | fmt_expr
                  | collect_expr
                  | calc_expr
                  | lookup_expr
                  | access_direct_expr
                  | builtin_fun
                  | value_expr
                  | static_ref
                  | sql_expr ;
pipe_item         = "|", pipe_fun ;
pipe_fun          = pipe_fun_privacy | pipe_fun_with_args | pipe_fun_simple ;

pipe_fun_privacy  = "mask", "(", mask_kind, { ",", named_arg }, ")"
                  | "mask_text", "(", mask_text_kind, { ",", named_arg }, ")"
                  | "hash", "(", [ hash_algo | named_arg ], { ",", named_arg }, ")"
                  | "tokenize", "(", [ named_arg, { ",", named_arg } ], ")"
                  | "remove" ;

pipe_fun_with_args = "nth", "(", unsigned, ")"
                   | "get", "(", key_path, ")"
                   | "on_fail", "(", string, ")"
                   | "starts_with", "(", string, ")"
                   | "map_to", "(", map_value, ")"
                   | "base64_decode", "(", [ encode_type ], ")"
                   | "path", "(", [ "name" | "path" ], ")"
                   | "url", "(", [ "domain" | "host" | "uri" | "path" | "params" ], ")"
                   | "intranet_replace", "(", ip_literal, ")"
                   | "Time::to_ts", "(", signed_int, ")"
                   | "Time::to_ts_ms", "(", signed_int, ")"
                   | "Time::to_ts_us", "(", signed_int, ")"
                   | "Time::from_ts", "(", signed_int, ")"
                   | "Time::from_ts_ms", "(", signed_int, ")"
                   | "Time::from_ts_us", "(", signed_int, ")"
                   | "Time::to_ts_zone", "(", signed_int, ",", ("s" | "ss" | "ms" | "us"), ")" ;

pipe_fun_simple   = "base64_encode"
                  | "hex_decode"
                  | "html_escape"
                  | "html_unescape"
                  | "str_escape"
                  | "json_escape"
                  | "json_unescape"
                  | "Time::to_ts"
                  | "Time::to_ts_ms"
                  | "Time::to_ts_us"
                  | "Time::from_ts"
                  | "Time::from_ts_ms"
                  | "Time::from_ts_us"
                  | "to_json"
                  | "to_str"
                  | "skip_empty"
                  | "ip4_to_int"
                  | "ip_to_biguint"
                  | "intranet_ip"
                  | "intranet_replace"
                  | "extract_main_word"
                  | "extract_subject_object" ;

mask_kind         = "ip" | "mobile" | "id_card" | "mail" | "domain"
                  | "name" | "address" | "company" | "keymsg" | "text" ;
mask_text_kind    = "pii" | "mobile" | "id_card" | "mail" | "ip" | "domain" | "http_auth" ;
hash_algo         = "sha256" | "sha1" | "md5" ;
named_arg         = ident, ":", arg_value ;
```

**说明**

- 顶层赋值会先窥视一个标识符。`read` / `take` / `calc` / `Now::` / 值字面量这类以标识符开头的管道可以省略 `pipe`
- 右值以 `@` 开头时，这个窥视失败，必须写成 `pipe @字段 | ...`。`@字段` 仍然是 `read(字段)` 的语法糖，用在 `pipe`、`fmt`、`calc`、`match` 内部
- 管道起点除 `read` / `take` / `@字段` 外，还可以是 `object`、`array`、`match`、`fmt`、`collect`、`calc`、`lookup_nocase`、`access_direct`、`Now::*`、值字面量、已声明的 static 符号，以及 `read()` / `take()` 的 `{ 默认值 }`
- `select` 也在管道源候选里。`oml_sql` 会读到分号为止，分号前的 `|` 会进入 WHERE 文本，因此 `select ... | 管道 ;` 不会被当成管道
- 当前实现中没有 `sxf_get(...)`、`str_unescape`
- `remove` 必须是管道最后一个算子
- 六个时间戳函数（`to_ts`/`to_ts_ms`/`to_ts_us`/`from_ts`/`from_ts_ms`/`from_ts_us`）的 `zone` 参数可选，默认东8区（正东负西，0 = UTC）；`|zone| > 23` 或超 i32 范围在解析期报错
- 隐私参数、`intranet_replace` 的占位地址、`on_fail` 的兜底语义见 [04-functions-reference.md](./04-functions-reference.md) 与 [functions/privacy_pipes.md](./functions/privacy_pipes.md)

**示例**

```oml
host = read(url) | url(host) ;
ts = pipe read(time) | Time::to_ts(0) ;
t = pipe read(ts_ms) | Time::from_ts_ms(0) ;
flag = pipe @message | starts_with('ERROR') | map_to(true) ;
side = read(src_ip) | intranet_ip | on_fail('unknown') ;
text = chars(hello) | mask(text, keep_first:1) ;
fallback = read(src_ip) { _ : ip(127.0.0.1) } | intranet_ip ;
```

---

## 对象与数组

```ebnf
object_expr       = "object", "{", object_item, { object_item }, "}" ;
object_item       = object_targets, "=", object_value, [ ";" ] ;
object_targets    = ( ident | "*" ), { ",", ident }, [ ":", data_type ] ;
object_value      = pipe_expr
                  | read_expr | take_expr | value_expr | builtin_fun | static_ref
                  | object_expr | array_expr ;

array_expr        = "array", "{", array_item, { array_item }, "}" ;
array_item        = object_expr | array_expr | read_expr | take_expr
                  | value_expr | builtin_fun | static_ref, [ ";" ] ;

collect_expr      = "collect", var_get ;
```

**说明**

- `object { ... }` 子项值支持 `read/take`、值字面量、`Now::*`、静态符号、管道（如 `read(src_ip) | mask(ip)`），以及嵌套 `object { ... }` 与 `array { ... }` 字面量
- `* = read(<字段>)` 是对象展开成员：把源 `obj` 字段的全部键值原样合并到当前对象。源字段缺失，或来源不是对象时，不写任何键。后续具名成员会覆盖同名键
- `array { ... }` 元素为完整的 object / 值表达式，求值后收集为对象数组（元素字段名不进入 JSON 输出）
- `collect` 的输入来源是一个 `var_get`（按 keys 收集为数组）

**示例**

```oml
info : obj = object {
    host : chars = read(hostname) ;
    city, province : chars = read() ;
} ;

roles_obj = object {
    source = object {
        entity_type = chars(host) ;
        host = object {
            id = read(asset_id) ;
            name = read(computer_name) ;
            ip = read(ip) ;
        } ;
    } ;
} ;

signatures = array {
    object { signer = read(process_sign) ; } ;
    object { signer = read(process_parent_sign) ; } ;
} ;

ports : array = collect read(keys:[sport, dport]) ;

// 整对象透传 + 注入（配合 WPL `json(obj@metric, ...)`）：
// 契约里未声明的动态 label 原样保留，同时注入选择类 label。
metric : obj = object {
    * = read(metric) ;
    tenant_id = read(option:[tenant_id]) ;
} ;
```

---

## `calc(...)`

```ebnf
calc_expr         = "calc", "(", add_expr, ")" ;
add_expr          = mul_expr, { ("+" | "-"), mul_expr } ;
mul_expr          = unary_expr, { ("*" | "/" | "%"), unary_expr } ;
unary_expr        = [ "-" ], primary_expr ;
primary_expr      = number | var_get | calc_fun | "(", add_expr, ")" ;
calc_fun          = ("abs" | "round" | "floor" | "ceil"), "(", add_expr, ")" ;
```

**说明**

- `calc` 里的字段访问支持 `read(...)`、`take(...)`、`@field`
- `%` 仅接受整数

---

## `match ... { ... }`

```ebnf
match_expr        = "match", match_source, "{", match_case, { match_case }, "}" ;
match_source      = var_get | "(", var_get, { ",", var_get }, ")" ;
match_case        = match_cond, "=>", match_value, [ "," ], [ ";" ] ;
match_value       = read_expr | take_expr | value_expr | collect_expr | static_ref ;
```

条件项的实际实现支持以下几类：

- 等值：`chars(ok)`
- 否定：`!chars(error)`
- 区间：`in (digit(200), digit(299))`
- 静态符号区间 / 等值
- 条件函数：
  - `starts_with`
  - `ends_with`
  - `contains`
  - `regex_match`
  - `is_empty`
  - `iequals`
  - `iequals_any`
  - `gt`
  - `lt`
  - `eq`
  - `in_range`
- OR 条件：`cond1 | cond2`

**重要限制**

- `match` 分支结果当前不直接接受 `calc(...)`
- 如需在分支里复用计算结果，先在前面绑定成字段，再在 `match` 中 `read(...)`

**示例**

```oml
level = match read(status_code) {
    in (digit(200), digit(299)) => chars(success) ;
    in (digit(500), digit(599)) => chars(server_error) ;
    _ => chars(other) ;
} ;

priority = match (read(city), read(level)) {
    (chars(bj) | chars(sh), chars(high)) => chars(p1) ;
    _ => chars(p9) ;
} ;
```

---

## `lookup_nocase(...)`

```ebnf
lookup_expr       = "lookup_nocase", "(", ident, ",", lookup_arg, ",", lookup_arg, ")" ;
lookup_arg        = lookup_expr
                  | pipe_expr_noprefix
                  | direct_expr
                  | sql_literal
                  | value_expr
                  | builtin_fun
                  | static_ref ;
pipe_expr_noprefix = pipe_source, pipe_item, { pipe_item } ;
```

**说明**

- 第一个参数是静态 object 符号名
- 第二、第三个参数可以是嵌套表达式，但受当前解析器 `lookup_arg` 集合约束

---

## SQL

```ebnf
sql_expr          = "select", sql_body, "where", sql_cond,
                    [ "order by", order_item, { ",", order_item } ],
                    [ "limit", unsigned ], ";" ;
order_item        = sql_ident, [ "asc" | "desc" ] ;
```

**当前实现特征**

- SQL 必须从 `select` 开始
- `where` 和结尾分号 `;` 都是必需的
- `order by` / `limit` 写在 `where` 条件之后，`limit` 必须在最后。没有 `where` 的 `select ... limit N` 解析失败
- `order by` 每一列按标识符校验：非空，字符只能是 ASCII 字母、数字、`_` 或 `.`，可选 `asc` / `desc`。因此 `order by 1`、`order by t.col desc` 可以通过，`order by a b` 不行。`limit` 只能是结尾的非负整数
- `select` 与 `where` 之间的 body：环境变量 `OML_SQL_STRICT` 默认开启（未设置即严格；仅 `0` 关闭）。严格模式下正文须能整理成 `<列> from <来源>`。列可以是标识符、`*` 或单层函数；来源是 `[A-Za-z0-9_.]`，或带可选别名的括号子查询。非严格模式校验失败时退回原文
- `where` 条件由内部条件解析器处理，可引用 `read(...)`
- `fn(...) = 字面量` 会改写成 `字面量 = fn(...)`。其中 `1 = ip4_between(x, a, b)` 再改写成 `a <= ip4_int(x) and b >= ip4_int(x)`

**示例**

```oml
user_name, level =
    select name, level
    from users
    where id = read(user_id)
    order by name asc
    limit 10 ;
```

---

## `static { ... }`

```ebnf
static_expr       = static_value | static_object | static_calc ;
static_value      = value_expr ;
static_object     = object_expr ;
static_calc       = "calc", "(", static_calc_expr, ")" ;
```

**限制**

- 不支持 `read(...)`、`take(...)`
- 不支持 `pipe`、`collect`
- 不支持 `fmt(...)`
- 不支持 `match`
- 不支持 `lookup_nocase(...)`
- 不支持 SQL
- 不支持 `Now::*`
- 不支持在 `static` 中引用其他静态符号

其中 `static_object` 的外层写法仍然是 `object { ... }`，但对象内部每个子项也必须继续满足上述静态限制。

---

## 批量目标

当目标名中包含 `*` 时，当前实现进入批量模式：

```oml
* = take() ;
alert* = take() ;
*_log = read() ;
*_mail = read() | mask(mail) ;
```

批量模式的来源只支持 `read(...)` / `take(...)`（可带默认值）。这两类来源后面可以再接管道。

---

## 当前语法边界

- 隐私处理通过管道算子完成
- `query ...`
- `sxf_get(...)`
- `static` 中执行运行期表达式
- `match` 分支里直接写 `calc(...)`
