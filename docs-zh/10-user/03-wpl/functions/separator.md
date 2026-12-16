# WPL 分隔符使用指南

## 概述

分隔符决定一个字段读到哪里结束。它写在**字段或分组**上，不是管道函数。

不要把分隔符写成规则体开头的 `| take(name) ...`。`take(name)` 只从已经解析出的 `json` / `kv` / `obj` 里按名字取子字段，不能代替字段声明，后面也不能再跟分隔符。

快捷分隔符是反斜杠加字符，例如 `\,`、`\s`、`\0`。字段级模式分隔符 `{...}` 见 [分隔符模式](../11-sep-pattern.md)。

## 快速开始

### 基本语法

```wpl
// 字段级：反斜杠紧挨字段
chars:name\,

// 组级：写在右括号后面，组内未单独指定的字段沿用它
(chars:name, digit:age)\,
```

优先级：字段级（3）覆盖组级（2）覆盖上游继承（1）。和 [语言基础](../02-wpl_basics.md#分隔符优先级与合并sep) 一致。

### 简单示例

```wpl
// 输入: "192.168.1.1 GET /api/users"
rule parse_log {
    (ip:ip, chars:method, chars:path\0)\s
}

// 输入: "Ada,30,Beijing"
rule parse_csv {
    (chars:name, digit:age, chars:city\0)\,
}
```

最后一个字段用 `\0` 读到结尾，避免它还要再找一个组级分隔符。

## 内置分隔符

这些记号定义在分隔符枚举里：`\s` 是一个空格，`\t` 是制表符，`\S` 是空格或制表符，`\0` 和 `0` 表示读到结尾。

### 1. 空格分隔符 `\s`

匹配单个空格字符。字段间可能有多个空格、制表符或换行时，使用 [模式分隔符](../11-sep-pattern.md) 中的 `\s`。

```wpl
// 输入: "192.168.1.1 GET /api/users"
rule parse_log {
    (ip:ip, chars:method, chars:path\0)\s
}
```

**适用场景**：

- Apache/Nginx 访问日志
- 空格分隔的简单日志
- 标准格式日志文件

### 2. 制表符 `\t`

匹配单个制表符字符。

```wpl
// 输入: "user001\t25\tBeijing"
rule parse_tsv {
    (chars:user_id, digit:age, chars:city\0)\t
}
```

**适用场景**：

- TSV（制表符分隔值）文件
- 由制表符分隔的表格数据
- 字段内容可能包含空格、但字段边界固定为制表符的日志

### 3. 空格或制表符 `\S`

匹配单个空格或单个制表符。

```wpl
// 输入里空格和制表符混用
rule parse_flexible {
    (chars:col1, chars:col2, chars:col3\0)\S
}
```

**适用场景**：

- 字段之间可能用空格或制表符分隔的日志
- 空格与制表符混用的文本数据
- 分隔符只有一个空白字符的简单记录

### 4. 读到结尾 `\0`

匹配输入结尾，让最后一个字段读取剩余内容。

```wpl
// 输入: "prefix_value some remaining text"
rule parse_to_end {
    (chars:prefix\_, chars:remaining\0)
}
```

**适用场景**：

- 读取记录末尾的自由文本
- 前面字段已解析、最后一个字段包含空格或其他分隔符
- 需要明确标记最后一个字段消费到输入末尾

`\0` 和 `0` 等价。

## 自定义分隔符

每个字面字符前面加一个反斜杠。解析器按「反斜杠 + 一个字符」重复读取，不是引号字符串。

```wpl
// 逗号分隔
rule commas {
    (chars:name\,, digit:age\,, chars:city\0)
}

// 竖线分隔
rule pipes {
    (chars:id\|, chars:status\0)
}

// 分号分隔
rule semis {
    (chars:key\;, chars:value\0)
}
```
多字符字面边界用字段级 `{...}`（模式里没有通配符时按字面匹配），例如 `{::}`、`{=>}`：

```wpl
// 输入: "host::8080"
rule double_colon {
    (chars:host{::}, digit:port\0)
}
```

`a | b` 这类「竖线两侧有空白」的日志，用**组级** `\|`：字段两侧空白会被跳过。不要写成字段级 `{ | }` 或 `\ \|\ ` 去“手搓”空格+竖线+空格。

```wpl
// 输入: "192.168.1.1 | admin | 2024-01-01 10:00:00"
rule pipe_sep {
    (ip:client, chars:user, chars:ts\0)\|
}
```

没有 `group { sep = \t }` 这种写法。组级分隔符就是右括号后面的 `\t`、`\,`、`\|`。

## 实际应用场景

### 场景 1：空格分隔的访问日志

带引号请求行和方括号时间的 Nginx combined 日志，不要拆成 `| take(...)`。现成写法在 [解析示例](../04-wpl_example.md) 的 `nginx_log`：`time/clf<[,]>`、`http/request"` 这些类型自己处理括号和引号。

下面只演示空格分隔的简化行：

```wpl
// 输入: "192.168.1.1 - alice /api/users 200 1234"
rule access_simple {
    (ip:client_ip, chars:identity, chars:user, chars:request, digit:status_code, digit:bytes_sent\0)\s
}
```

### 场景 2：TSV

```wpl
// 输入: "2024-01-29\t10:30:45\tERROR\tDatabase connection failed"
rule tsv_log {
    (chars:date, chars:time, chars:level, chars:message\0)\t
}
```

### 场景 3：CSV

```wpl
// 输入: "John Smith,30,New York,Engineer"
rule csv_parser {
    (chars:name, digit:age, chars:city, chars:job\0)\,
}
```

引号里还嵌着逗号时，不要靠字符分隔符硬切，改用 `kv`、`json` 或带边界的类型。

### 场景 4：键值日志

`key=value` 用 `kv` / `kvarr`，不要把 `=` 和分隔符拆成两个假字段。

```wpl
// 输入: "user=admin;action=login;ip=192.168.1.1;status=success"
rule kv_log {
    (kvarr\;)
}
```

若必须按字符切：

```wpl
rule kv_sliced {
    (chars:user\=, chars:user_value\;, chars:action\=, chars:action_value\;, chars:ip_key\=, ip:ip_value\;, chars:status_key\=, chars:status_value\0)
}
```

### 场景 5：字段级覆盖组级

```wpl
// 组级是逗号；第二个字段自己用竖线，并停在竖线前
// 输入: "x,y|z"
rule override_sep {
    (chars:a, chars:b\|)\,
}
```

### 场景 6：跳过不需要的字段

忽略用类型 `_`，不是名为 `_skip` 的普通字段。

```wpl
// 输入: "keep,drop,keep2"
rule skip_fields {
    (chars:field1, _, chars:field3\0)\,
}
```

### 场景 7：多种字符

```wpl
// 输入: "192.168.1.1:8080/api/users?id=123"
rule url_parse {
    (ip:ip\:, digit:port\/, chars:api_path\/, chars:resource\?, chars:query_string\0)
}
```

### 场景 8：混合空白

字段之间可能是空格或制表符时，用 `\S`（单个空格或单个制表符）：

```wpl
// 输入: "192.168.1.1\tGET /api/data"
rule flexible_whitespace {
    (ip:ip, chars:method, chars:path\0)\S
}
```

连续多个空白、或要跳过两侧空白时，改用 [模式分隔符](../11-sep-pattern.md)。

### 场景 9：简化 Syslog 行

```wpl
// 输入: "Jan 29 10:30:45 hostname app[1234]: Error message here"
rule syslog_simple {
    (chars:month, digit:day, chars:time, chars:hostname, chars:app_tag{: }, chars:message\0)\s
}
```

`app[1234]:` 这类带括号的标签，若类型已能吃掉边界，优先用专用类型；上面用字段级 `{: }` 只是演示「读到冒号加空格再停下」。

### 场景 10：结构化片段（竖线 + 两侧空白）

```wpl
// 输入: "level=error | module=database | msg=Connection timeout"
rule structured_pipe {
    (chars:level, chars:module, chars:message\0)\|
}
```

组级 `\|` 会跳过字段两侧空白。每个片段仍是 `key=value` 时，也可以改成整体用 `kv` / `kvarr`。

## 分隔符优先级

三个级别，高的覆盖低的（与 [语言基础](../02-wpl_basics.md#分隔符优先级与合并sep) 一致）：

| 级别 | 优先级 | 写法 |
|------|--------|------|
| 字段级 | 3（最高） | 紧挨字段：`chars:name\,` 或 `chars:name{...}` |
| 组级 | 2 | 写在右括号后：`(....)\,` |
| 继承 | 1（最低） | 来自上游规则/外层组的默认分隔符 |

```wpl
// 组级是逗号；第二个字段用字段级竖线覆盖
// 输入: "x,y|z"
rule priority_demo {
    (chars:a, chars:b\|, chars:c\0)\,
}
```

- `a` 用组级 `\,`
- `b` 用字段级 `\|`
- `c` 用 `\0` 读到结尾

没有 `group { sep = \t }` 这种块写法。

## 分隔符行为

### 单次匹配

分隔符只在**当前字段**结束处匹配一次，不会全局替换：

```wpl
// 输入: "hello,world,test"
rule once {
    (chars:first\,, chars:second\,, chars:third\0)
}
```

依次得到 `hello`、`world`、`test`；每个逗号只消费一次。

### 分隔符会被消费

匹配到的分隔符会从输入中去掉，下一个字段从分隔符之后开始读。

### 找不到分隔符时

若一直读到输入末尾仍未遇到分隔符，该字段通常会吃掉剩余内容（具体取决于字段类型与是否还有后续字段）。最后一个字段建议显式写 `\0`。

## 高级用法

### 处理可选 / 空字段

连续分隔符会留下空字符串字段，不会自动合并：

```wpl
// 输入可能是: "user,30,city" 或 "user,,city"
rule optional_age {
    (chars:name\,, chars:age\,, chars:city\0)
}
```

空 `age` 若不允许，用 `digit:age` 等类型约束，或后续管道过滤。

### 组合多种分隔符

同一条规则里可以混用字段级快捷符与模式：

```wpl
// 输入: "192.168.1.1:8080/api/users?id=123"
rule mixed_seps {
    (ip:ip\:, digit:port\/, chars:path\?, chars:query\0)
}
```

### 跳过不需要的字段

见 [场景 6](#场景-6跳过不需要的字段)：用类型 `_` 丢弃中间列。

## 使用限制

### 1. 快捷分隔符不是正则

`[0-9]+` 不会被当成分隔符。复杂切分用 `{...}`，见 [分隔符模式](../11-sep-pattern.md)。

### 2. 字面分隔符区分大小写

`\A\B\C` 和 `\a\b\c` 是不同的分隔符。

### 3. 没有空字符串分隔符

要读到结尾用 `\0`，不要写空的 `""` 分隔符。

### 4. 转义范围

`{}` 外已定义的转义是 `\s`、`\t`、`\S`、`\0`（以及 `0`）。其它字符写成 `\x` 这样的字面转义；不要假设 `\n`、`\r` 在快捷分隔符里有单独含义。

### 5. 组级写法

组级分隔符写在右括号后面（`\t`、`\,`、`\|` 等），没有 `group { sep = ... }`。

### 6. 不要用 `take` 声明字段

`| take(name) separator` 不是字段声明。`take` 是管道函数，只能挂在已解析的 `json` / `kv` / `obj` 后面。

## 性能说明

### 单字符快捷分隔符

`\,`、`\s`、`\t` 等走直接查找，通常是最轻的切分方式。

### 多字符字面 / 模式分隔符

多字符字面模式（如 `{::}`、`{=>}`）比单字符快捷符更重一些。带两侧空白的竖线日志用组级 `\|`，不要用字段级 `{ | }` 去手搓。

### 选用建议

固定词、专用类型能表达的边界，优先不用正则去“切字段”。能用 `\s` / `\,` 就不要上复杂 `{...}`。

## 错误处理

### 常见错误

#### 1. 分隔符未找到

后续字段对不齐，或最后一个字段吞掉了过多内容。核对样本里的实际分隔字符（空格 vs Tab），必要时对最后字段用 `\0`。

#### 2. 分隔符语法错误

常见原因：把 `| take(...)` 当字段写、使用 `group { sep = ... }`、或把正则写进快捷分隔符。改为字段/组级 `\...` 或字段级 `{...}`。

#### 3. 字段顺序与样本不一致

分隔符本身正确，但字段类型或顺序与输入不匹配时，会在中途失败。用 `wpadm rule parse` 逐段加字段排查。

## 最佳实践

### 1. 优先使用内置快捷符

`\s`、`\t`、`\S`、`\,`、`\|` 优先；少写长串字面转义。

### 2. 明确指定最后字段的分隔符

最后一个字段写 `\0`，意图更清楚，也避免还去找组级分隔符。

### 3. 使用 `\S` 或模式处理不规范空白

混用空格/Tab 时，`\s` 容易失败；连续空白用 [模式分隔符](../11-sep-pattern.md)。

### 4. 键值日志优先结构化类型

`key=value` 用 `kv` / `kvarr`，不要把 `=` 和 `;` 拆成一对假字段，除非确实要按字符切片。

### 5. 组合使用字段级和组级

多数字段共用组级分隔符，少数例外写在字段上，减少重复。

## 调试技巧

### 1. 逐字段验证

先只写第一个字段和分隔符，用 `wpadm rule parse` 确认后再逐个追加。

### 2. 检查不可见字符

空格和 Tab 用 `cat -A` 或 `hexdump -C` 看原始字节，避免把 `\t` 写成 `\s`。

### 3. 对照样本键名与边界

字段名、分隔符都以样本为准；改完规则立刻用同目录的 `sample.dat` 回归。

## 常见问题 (FAQ)

### Q1: `\s` 和 `\S` 有什么区别？

- `\s`：一个空格
- `\S`：一个空格或一个制表符

`{}` 模式内部的 `\s` 是另一套规则（一串空白），不要和这里混用。

### Q2: 如何处理连续的分隔符？

例如 `"a,,c"`：中间字段会得到空字符串。若空字段不合法，用类型约束或后续管道过滤；不要指望分隔符自动合并连续分隔符。

### Q3: 分隔符会影响性能吗？

会，但通常不是主瓶颈。单字符快捷符最轻；多字符模式更重。优先选对分隔符类型，而不是为了速度牺牲正确性。

### Q4: 如何解析嵌套结构？

外层用组分隔符切开，内层换成 `kv`、`kvarr` 或 `json`。需要“读到某个关键字再停下”时用字段级 `{...}`，见 [分隔符模式](../11-sep-pattern.md)。不要再写规则级 `| take(...)`。

### Q5: 分隔符可以是中文吗？

可以。中文逗号是一个字符，写成 `\，`。不要写成 `| take(field) ，` 或加引号。

### Q6: `\0` 和省略分隔符有区别吗？

建议最后一个字段显式写 `\0`。省略时行为依赖继承/组级分隔符，读起来不直观，也更容易在改组级分隔符时踩坑。

### Q7: 如何处理引号内的分隔符？

字符快捷分隔符看不到引号上下文。CSV 里 `"a,b",c` 这类情况，不要靠 `\,` 硬切；改用能处理引号边界的类型，或先用 `json` / `kv` 等结构化解析。

## 相关文档

- [分隔符优先级](../02-wpl_basics.md#分隔符优先级与合并sep)
- [分隔符模式 `{...}`](../11-sep-pattern.md)
- [Nginx combined 示例](../04-wpl_example.md)
- [函数参考](../08-functions-reference.md)
