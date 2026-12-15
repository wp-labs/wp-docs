# WPL 语言基础

本文档介绍 `wp-lang` 中的 WPL 规则语言基础元素与常用写法，内容与当前解析实现保持一致。

WPL 用于定义“规则（rule）”，每条规则由一个或多个“分组（group）”构成，分组内包含若干“字段（field）”抽取项。

提示：完整的形式化语法见《WPL 语法（EBNF）》：`./09-grammar-reference.md`。

## 最小示例

```wpl
package net {
  rule nginx_access {
    (
      digit:status,
      time_3339:recv_time,
      ip:client_ip,
      http/request,
      http/agent"
    )
  }
}
```

## 基本结构


![](../../images/wpl-struct.png)

- package：包名作为作用域；一个包内包含多条 rule
- rule：规则名可包含路径分隔符（`/a/b`）,
- 表达式（Express）：可含“预处理管道”与一个或多个“分组”

```text
IjE5Mi4xNjguMS4xMCAxMC4wLjAuMjAgMjAyNC0wNi0wMSAxMjowMDowMCAtIC0gLSAtIC0gW0dFVCAvYXBpL3YxL3VzZXJzIEhUVFAvMS4xXSBcIk1vemlsbGEvNS4wIChYMTE7IExpbnV4IHg4Nl82NClcIiI=
```

base64解码处理后进入分组的文本：

```text
192.168.1.10 10.0.0.20 2024-06-01 12:00:00 - - - - - [GET /api/v1/users HTTP/1.1] "Mozilla/5.0 (X11; Linux x86_64)"
```

```wpl
package demo {
  // 可选：标签/复制原文注解可加在 package 或 rule 上，编译时会合并
  #[tag(sys:"ids"), copy_raw(name:"raw_payload")]
  rule /service/http {
    // 预处理（可选）。行尾的 // 不会被去掉，注释要单独成行
    |decode/base64|unquote/unescape|
    (
      // 基本字段
      ip:src_ip,
      ip:dst_ip,
      time:occur_time,
      // 连续占位字段（忽略接下来连续的5个数据字段）
      5*_,
      // 范围定界格式 <beg,end>
      http/request<[,]>,
      http/agent"
    )
  }
}
```

## 分组（Group）

- 形式：`(<fields>)[N][SEP]`
- 元信息（可选）：`alt | opt | some_of | seq | not`
- 分组级 `[N]` 会写到组内每个字段的 `length` 元数据。它不是 digit/chars 的最大长度；`json` / `proto_text` 在未另外指定深度时，用它作为最大嵌套深度（缺省 128）
- 分隔符 `SEP` 写法为逐字符反斜杠转义：如 `\,` 表示 `,`，`\!\|` 表示 `!|`

示例（`seq` 可省略，与裸写 `(...)` 相同）：
```wpl
seq(ip:sip,2*_,time:recv_time<[,]>,http/request:req",http/status:status,digit:bytes,chars:referer",http/agent:ua",chars:xff")
```

对应日志：

```text
192.168.1.2 - - [06/Aug/2019:12:12:19 +0800] "GET /nginx-logo.png HTTP/1.1" 200 368 "http://example.com/" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5)" "10.0.0.1"
```

`2*_` 丢掉中间的两个 `-`；`time... <[,]>` 吃方括号里的时间；带 `"` 的字段按引号取出 request / referer / ua / xff。

尾随逗号规则（两者均允许）：
- 分组字段列表允许尾随逗号；
- 子字段列表允许尾随逗号。

```wpl
// 正确：分组允许尾随逗号
rule ok_group { (ip, digit,) }
```

```text
192.168.1.1 8080
```

```wpl
// 正确：子字段允许尾随逗号
rule ok_subfields { (kvarr(ip@src, digit@port,)) }
```

```text
src=192.168.1.1,port=8080
```

## 分组元信息语义（alt/opt/some_of/seq/not）

- seq（默认）：按声明顺序依次匹配每个字段；任一字段失败导致整个分组失败。连续字段（如 `3*ip`）会在该位置多次尝试直到次数耗尽或失败。裸写 `(...)` 与 `seq(...)` 等价。
- alt（择一）：按顺序尝试分组内各字段，只要有一个字段成功就停止；若全部失败则分组失败。常用于“同位不同类型”的容错匹配，如 `alt(ip,digit)`。
- some_of（尽可能多）：在当前位置反复尝试匹配“任一字段”，每次循环最多消费一个字段；直到一次循环中所有字段都失败为止（此时停止且不报错）。常用于扫描“零散重复”的键值、片段等。
- opt（可选）：仅尝试匹配分组内的第一个字段，一次机会；失败不报错，继续后续分组。建议在 `opt(...)` 内仅写一个字段，额外字段将被忽略。
- not（负向断言）：内部字段不匹配时分组成功。不消费输入的前瞻优先写 `not(peek_symbol(...))`。详见 [functions/groups.md](./functions/groups.md)。

示例

```wpl
// seq：全部匹配且按顺序
rule g_seq { (ip, time_3339) }

// alt：择一匹配
rule g_alt { alt(ip, digit) }

// some_of：尽可能多地匹配（每轮最多消费一个）
rule g_some_of { some_of(ip, digit) }

// opt：可选（建议仅一个字段）
rule g_opt { opt(ip) }

// not：负向断言（内部不匹配才成功；前瞻用不消费的 peek_symbol）
rule g_not { not(peek_symbol(ERROR)), (chars:msg) }
```

注意
- 分组级 `[N]` 会复制到组内每个字段的 `length`。含义与字段上的 `[N]` 相同：存成元数据；`json` / `proto_text` 用作最大嵌套深度。组级分隔符记在分组上，作为该组的分隔符。
- `some_of` 与 `alt` 在嵌套到 `kv/json` 等复合类型时的具体行为，依赖协议解析器实现；常见用法是在键值对中匹配“候选值之一”或“尽可能多的候选值”。

## 字段（Field）

通用形态（按顺序可选）：

```text
[N*] DataType [ (symbol 内容) ] [ (子字段列表) ] [:name] [ [len] ] [ 格式 ] [ 分隔符 ] { | 管道 }
```

- 重复计数：`*ip` 或 `3*ip` 表示连续匹配同一字段（次数写在类型前面）。`_` 是忽略类型，`2*_` 表示连续忽略 2 个字段
- 数据类型：经 `wpl_meta_from_name` 对应到 `wp_model_core::model::DataType`。WPL 关键字 `digit` 映射为 `DataType::Int`；其余名字走 `DataType::from`。例如：`digit`/`time_3339`/`ip`/`kv`/`json`/`http/request`
- symbol 内容：仅 `symbol`/`peek_symbol` 可带，如 `symbol(boy)`
- 子字段：用于 `kv/json/array/obj` 等复合类型，形如 `(digit@message_type, time@access_time)`
- 命名：`:name` 指定抽取后的目标字段名。字段名允许字母、数字、`_`、`.`、`-`，不允许 `/`（`chars:http/referer` 非法，应写成 `chars:http_referer`）
- `[N]`：写入字段元数据 `length`。解析 `digit`/`chars` 时不作为最大长度。`json` 与 `proto_text` 用它作为最大嵌套深度（未写时默认 128）。样例生成时，`chars` 会把它当作生成长度
- 格式：
  - 范围定界：`<beg,end>`，如 `<[,]>` 表示方括号定界，不是逗号分隔
  - 引号：`"`（等价首尾均为 `"`）
- 分隔符：反斜杠转义。`\,` 是逗号，`\s` 是一个空格，`\S` 是空白（空格或制表符）。`_` 不是分隔符
- 字段级管道：`| f_has(name)`、`| has()`，或 `| (time,ip)`（可嵌套一个分组作为管道）

示例：
```wpl
(
  ip:sip,               // 命名字段
  2*_,                  // 连续忽略 2 个字段
  time<[,]>,            // 方括号定界
  http/request",
  digit\,               // 以逗号结束；[N] 不会截断整数
  json(chars@key)[3] | f_has(src)  // [3] 是 JSON 最大嵌套深度；f_has 检查字段
)
```

### 子字段（SubFields）

- 形态：`( <sub_field> [, <sub_field>]* )`
- 子字段写法与普通字段一致，额外支持 `opt(DataType)` 标注为可选
- 子字段键：默认键为 `*`（通配）；显式使用 `@ref/path` 指定键

示例：
```wpl
kv(
  time@access_time,
  ip@sip,
  opt(digit)@dns_type
)
```

## 预处理管道（表达式级）

写在表达式起始处：`|decode/base64|unquote/unescape|`。与字段级 `| ...` 管道不同，预处理作用域为整条规则的输入原文。

### 用途与执行时机
- 作用域：在解析字段前，对整行原始输入进行一次或多次顺序转换；转换后的文本再进入分组/字段解析。
- 执行顺序：自左向右；每个步骤的输出作为下一个步骤的输入。
- 失败处理：任一步骤失败即报错；未知步骤名会在装配阶段报 `UnSupport(<name>)`。

### 语法与可用步骤
- 语法：`'|' ws? preproc_step { ws? '|' ws? preproc_step } ws? '|'`（必须以 `|` 结尾，支持空白）。
- `preproc_step` 支持两类：
  1. **内置步骤**：与旧语法一致，token 需满足 `take_key` 规则（字母、数字、`_`、`/`、`-`、`.` 等）。
  2. **自定义扩展**：写成 `plg_pipe/<name>`，解析器会在预处理注册表中按名称查找实现。
- 内置步骤（实现在 `eval/builtins`，另外可以挂 `plg_pipe/<name>`）：
  - `decode/base64`：对整行进行 Base64 解码；失败报错。
  - `decode/hex`：按十六进制文本进行解码（如 `48656c6c6f` → `Hello`）。
  - `unquote/unescape`：去掉所有 `"`，并把 `\` 后面的一个字节当作转义结果留下。
  - `strip/bom`：去掉数据里的 BOM（UTF-8/16/32，任意位置）；没有 BOM 时原样返回。
  - `json_like`：去掉前导空白和 BOM 后，以 `{` 开头且同时含 `:` 与 `"`，或以 `[` 开头且含 `,`、`]` 或 `{` 时原样通过；否则返回 NotMatch。不改写输入。
- 自定义 `plg_pipe/<name>`：通过 `wp_lang::register_wpl_pipe!("NAME", builder)` 注册，`builder` 返回实现 `PipeProcessor` 的处理器。

### 示例
```wpl
// 1) 先 Base64，再解压/还原引号（示例步骤名 zip 仅作演示，非内置）
rule r1 {
  |decode/base64|unquote/unescape|
  (json(chars@payload))
}

// 2) 仅进行十六进制解码
rule r2 {
  |decode/hex|
  (chars:raw)
}

// 3) strip/bom：去掉 BOM 后再解析（输入可为 UTF-8 BOM + 1.2.3.4）
rule r3 {
  |strip/bom|
  (ip:v)
}

// 4) json_like：像 JSON 才放行；不像则 NotMatch（不改写内容）
rule r4 {
  |json_like|
  (json(digit@a))
}
// 输入 {"a":1} → a=1；输入 hello world → NotMatch
```

### 常见问题与提示
- 预处理步骤名必须以 `|` 收尾，否则会产生语法错误（实现强校验）。
- 仅有 `plg_pipe/<name>` 可以挂载外部扩展，注册宏是 `wp_lang::register_wpl_pipe!`（`#[macro_export]`，编译期直接调用）。
- 预处理只影响“整行输入”，不会对字段子串单独生效；字段层面的转换请使用字段级 `| fun(...)` 管道。

## 字段级函数（管道）

- 当前字段：`has()`、`chars_has`、`chars_not_has`、`chars_in`、`digit_has`、`digit_in`、`digit_range(begin, end)`、`ip_in`、`regex_match`、`starts_with`、`chars_replace`、`json_unescape`、`base64_decode`、`take`、`last`
- 指定字段（`f_`）：`f_has(name)`、`f_chars_has`、`f_chars_not_has`、`f_chars_in`、`f_digit_has`、`f_digit_in`、`f_ip_in`
- 包装：`not(inner)`

示例：
```wpl
(json(chars@name, chars@code) | f_chars_not_has(code, missing))
```

## 注解（Annotation）

支持添加在 package 或 rule 前，编译时会合并到 rule：

```wpl
#[tag(t1:"id",t2:"sn"), copy_raw(name:"raw")]
package test {
  #[tag(t3:"sub")]
  rule x { (digit,time) }
}
```

注解值支持通用引号字符串（可包含空格、中文与转义）：

```wpl
#[tag(desc:"中文 标记", note:"say \"hi\"")]
package demo { rule x { (digit) } }
```

也可以使用原始字符串，减少转义负担（不处理反斜杠转义）：

```wpl
#[tag(path:r#"C:\\Program Files\\App"#, note:r#"a\b\c \"quote\""#)]
package demo { rule x { (digit) } }
```

## 插件（Plugin）

自定义预处理写在规则级管道里，两种写法解析后都是 `plg_pipe/<name>`：

```wpl
rule test_plugin {
  |plg_pipe/dayu|
  (json(_@_origin,_@payload/packet_data))
}

rule test_plugin_paren {
  |plg_pipe(dayu)|
  (json(_@_origin,_@payload/packet_data))
}
```



## 常用数据类型（节选）

- 基础：`bool` `chars` `digit` `float` `_` `sn`
- 时间：`time` `time_iso` `time_3339` `time_2822` `time_timestamp`
- 网络：`ip` `ip_net` `port`
- 文本/协议：`hex` `base64` `kv` `kvarr` `kvarr_raw` `json` `exact_json` `xml` `http/request` `http/status` `http/agent` `http/method`
- 结构：`obj` `array[/subtype]` `symbol` `peek_symbol`

`domain`、`email`、`url`、`id_card`、`mobile_phone`、`bigint` 能被 `DataType::from` 接受，但 `ParserFactory::create_simple` 没有对应分支，当前规则工厂加载失败。`port` 使用整数解析器，不校验 1–65535。`sn` 匹配 `[A-Za-z0-9-]+`，解析时不会自动生成流水号。`time_timestamp`（别名 `time/timestamp`、`time/epoch`）先尝试 16 位微秒、再 13 位毫秒，最后把 1–10 位当作秒；11–12 位失败。

更多产生式请参考《WPL 语法（EBNF）》：[09-grammar-reference.md](./09-grammar-reference.md)。


## Array 类型

- 语法：`array[/subtype]`（如：`array/digit`、`array/chars`、`array/array/digit`）；不写 subtype 时默认为 `auto`。
- 作用：解析中括号数组文本（如 `[1,2,3]`），按元素展开为独立字段，路径命名为 `<name>/[index]`。
- 元素规则：
  - 分隔：逗号 `,`；允许尾随逗号（`[1,2,3,]` 合法）。
  - 结束：右括号 `]`；支持空数组 `[]`。
  - 字符串元素使用引号包裹，内部逗号不会被误分隔（优先按引号解析）。
- 示例：
  ```wpl
  rule arr { (array/digit:nums) }
  // "[1,2,3,]" -> nums/[0]=1, nums/[1]=2, nums/[2]=3

  rule arr2 { (array/chars:items) }
  // "[\"hello\", \"_F]fe\", \"!@#$*&^\\\"123\"]" -> items/[0]="hello", items/[1]="_F]fe", items/[2]="!@#$*&^\"123"
  ```

## KV类型

### KvArr 类型（键值对数组）

- 语法：`kvarr(subfield1, subfield2, ...)`
- 作用：解析 `key=value` 或 `key:value` 格式的键值对数组，支持逗号或空格分隔。
- 支持格式：
  - 逗号分隔：`a="foo", b=bar, c=123`
  - 空格分隔：`a="foo" b=bar c=123`
  - 混合分隔：`a="foo", b=bar c=123`
  - 键值分隔符：支持 `=` 或 `:` (如 `a=1` 或 `a:1`)
- 值类型支持：
  - 字符串：带引号或不带引号（如 `"value"` 或 `value`）
  - 数字：整数和浮点数（如 `123` 或 `1.25`）
  - 布尔值：`true` 或 `false`（不区分大小写）
  - 自动类型推断：根据值的格式自动判断类型
- 重复键处理：
  - 当同一个键出现多次时，会自动添加数组索引
  - 例如：`tag=alpha tag=beta tag=gamma` → `tag[0]="alpha"`, `tag[1]="beta"`, `tag[2]="gamma"`
- 子字段配置：
  - 支持在括号内定义子字段的类型和名称映射
  - 支持元字段（`_@name`）来忽略特定键
  - 支持嵌套解析器（通过子字段配置触发）
- 示例：
  ```wpl
  // 基本用法
  rule parse_kvarr { (kvarr(ip@sip, digit@cnt)) }
  // 输入："sip=192.168.1.1, cnt=42"
  // 输出：sip=192.168.1.1 (ip类型), cnt=42 (digit类型)

  // 空格分隔
  rule parse_whitespace { (kvarr(chars@a, chars@b, digit@c)) }
  // 输入："a=\"foo\" b=bar c=1"
  // 输出：a="foo", b="bar", c=1

  // 重复键自动索引
  rule parse_repeated { (kvarr(chars@tag)) }
  // 输入："tag=alpha tag=beta tag=gamma"
  // 输出：tag[0]="alpha", tag[1]="beta", tag[2]="gamma"

  // 类型自动推断
  rule parse_types { (kvarr(bool@flag, float@ratio, chars@raw)) }
  // 输入："flag=true ratio=1.25 raw=value"
  // 输出：flag=true (bool), ratio=1.25 (float), raw="value" (chars)

  // 忽略元字段
  rule parse_with_meta { (kvarr(_@note, digit@count)) }
  // 输入："note=something count=7"
  // 输出：note (ignored), count=7
  ```

### KvArr Raw 类型（快速键值对数组）

- 语法：`kvarr_raw(subfield1, subfield2, ...)`
- 作用：解析 `key=value` 或 `key:value` 格式的键值对数组；默认不做自动类型推断，所有未显式声明的 value 都输出为 `chars`。
- 性能定位：适合大量 KV 字段的日志，例如防火墙日志。`kvarr_raw\|` 对单字符字面分隔符有专用快路径。
- 与 `kvarr` 的区别：
  - `kvarr` 默认会把 `123` 推断为 `digit`、`true` 推断为 `bool`、`1.25` 推断为 `float`。
  - `kvarr_raw` 默认全部保留为字符串；只有写入子字段声明的 key 才按声明类型深入解析。
  - `kvarr_raw` 识别第一个 `=` 或 `:` 作为 key/value 分隔符；value 内后续的 `:` 会保留为字符串内容。
- 示例：
  ```wpl
  rule raw_all_chars { (kvarr_raw\,) }
  // 输入：x="a", b = 123, c = good
  // 输出：x="a" (chars), b="123" (chars), c="good" (chars)

  rule raw_with_explicit_type { (kvarr_raw(digit@b)\,) }
  // 输入：x="a", b = 123, c = good
  // 输出：x="a" (chars), b=123 (digit), c="good" (chars)
  ```

# 分隔符优先级与合并（sep）

- 来源与写法：
  - 字段级：在字段末尾用反斜杠转义指定，如 `digit\,`、`chars\!\|`（优先级 3，覆盖）。
  - 组级：在分组右括号后指定，如 `(ip, digit)\,`（优先级 2，默认）。
  - 上游继承：来自外层上下文（如 kv/json/array/管道等）或默认空格（优先级 1，继承）。
- 合并规则（combo）：
  - 字段级(3) 覆盖 组级(2) 覆盖 上游(1)；否则继承上游。
  - 特殊值：`\s` 表示空格；`\0` 或 `0` 表示读到行尾。
  - 打印规则：sep 标记默认会打印为反斜杠转义形式；某些“推断 sep”不会在格式化输出中重复打印（实现层“推断”）。

示例：

```wpl
// 1) 组分隔符应用于组内：
rule g1 { (chars:a, chars:b)\| }
// 输入："foo|bar"  => a = foo, b = bar

// 2) 字段分隔符高于组分隔符：
rule g2 { (chars:a, chars:b\|)\, }
// 输入："x,y|z" => a = x（用组分隔符 ,）, b = y（用字段分隔符 |）

// 3) 读到行尾（\0）：
rule g3 { (kv, chars\0) }
// 第二个字段捕获到行尾；常见于最后一个字段吸收余量
```
