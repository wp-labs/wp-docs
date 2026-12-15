# WPL 完整类型系统示例

> 主示例展示常用类型组合，其他可加载类型由补充示例覆盖

本文以当前 wparse（0.42 / wp-lang ~0.10）的语法展示类型解析示例。其他可加载类型见[补充示例](#-补充示例)；`domain` / `email` / `url` / `id_card` / `mobile_phone` / `bigint` 等 `UnSupport` 见 [07-language-reference.md](./07-language-reference.md)。

示例中，`peek` / `symbol` 共用 `peek_symbol` 字段；含空格的 RFC2822 时间使用引号字段；`bool` 放在同组末尾；`kvarr`、`kvarr_raw` 和 `bad_json` 使用独立样本，避免影响后续字段解析。

---

## 📑 文档导航

| 章节 | 说明 |
|------|------|
| [类型覆盖清单](#-类型覆盖清单) | 主示例 + 补充示例覆盖的类型 |
| [完整示例](#-完整示例) | 多种类型组合示例 |
| [补充示例](#-补充示例) | 需要单独样本展示的类型 |
| [类型详解](#-类型详解) | 每种类型的详细说明 |
| [使用建议](#-使用建议) | 学习路径和实战建议 |
| [快速导航](#-快速导航) | 快速跳转到需要的内容 |

---

## 📋 类型覆盖清单

### 主示例类型

| 类别 | 包含类型 | 数量 |
|------|---------|------|
| **基础类型** | `peek_symbol`、`symbol`、`bool`、`chars`、`digit`、`float` | 6 |
| **时间类型** | `time_3339`、`time_2822`、`time/clf`、`time_timestamp` | 4 |
| **网络类型** | `ip`、`ip_net`、`port` | 3 |
| **结构化类型** | `json`（`kvarr` 见补充） | 1 |
| **协议类型** | `http/request`、`http/status`、`http/agent`、`http/method` | 4 |
| **编码类型** | `hex`、`base64` | 2 |
| **特殊类型** | `sn` | 1 |
| **主示例小计** | | **21** |

### 补充示例类型

| 类别 | 包含类型 |
|------|---------|
| **基础** | `_` |
| **时间** | `time`、`time_iso` |
| **结构化** | `kv`、`kvarr`、`kvarr_raw`、`exact_json`、`bad_json`、`obj`、`array`、`array/digit`、`array/chars`、`xml` |
| **协议 / 推断** | `proto_text`、`auto` |

---

## 🚀 完整示例

### 输入数据

```
peek_symbol "hello world" 123 3.14 2026-01-19T12:34:56Z 2022-03-21T12:34:56+00:00 "Mon, 07 Jul 2025 09:20:32 +0000" [06/Aug/2019:12:12:19 +0800] 1647849600 192.168.1.100 192.168.0.0/24 {"strict":true} "GET /api/users HTTP/1.1" 200 "Mozilla/5.0" "POST" 8080 ABC123XYZ 0x1A2B YmFzZTY0ZGF0YQ== true
```

### WPL 规则

```wpl
package wpl_example {
  rule full_types {
    (
      // 1. peek_symbol - 预读，不移动输入
      peek_symbol(peek_symbol):peek_sym,

      // 2. symbol - 消费同一段文本（此时输入仍是 peek_symbol）
      symbol(peek_symbol):sym,

      // 3. chars - 字符串（带引号）
      chars:quoted_str",

      // 4. digit - 整数
      digit:integer,

      // 5. float - 浮点数
      float:float_val,

      // 6. time_3339 - ISO 8601 / RFC3339
      time_3339:time_iso,

      // 7. time_3339 - RFC3339（带时区）
      time_3339:time_rfc3339,

      // 8. time_2822 - RFC2822（邮件时间格式，引号定界）
      time_2822:time_rfc2822",

      // 9. time/clf - Common Log Format（Apache/Nginx）
      time/clf:time_clf<[,]>,

      // 10. time_timestamp - Unix 时间戳
      time_timestamp:timestamp,

      // 11. ip - IP 地址
      ip:ip_addr,

      // 12. ip_net - IP 网段（CIDR）
      ip_net:ip_network,

      // 13. json - JSON 对象
      json(bool@strict):json_data,

      // 14. http/request - HTTP 请求行
      http/request:http_req",

      // 15. http/status - HTTP 状态码
      http/status:http_status,

      // 16. http/agent - User-Agent
      http/agent:user_agent",

      // 17. http/method - HTTP 方法
      http/method:http_method",

      // 18. port - 端口号
      port:port_num,

      // 19. sn - 序列号
      sn:serial,

      // 20. hex - 十六进制
      hex:hex_data,

      // 21. base64 - Base64 编码
      base64:base64_data,

      // 22. bool - 同组须放最后
      bool:bool_val
    )
  }
}
```

### 输出结果（字段摘要）

```
peek_sym / sym  = peek_symbol
quoted_str      = hello world
integer         = 123
float_val       = 3.14
time_iso        = 2026-01-19 12:34:56
time_rfc3339    = 2022-03-21 12:34:56
time_rfc2822    = 2025-07-07 09:20:32
time_clf        = 2019-08-06 12:12:19
timestamp       = 2022-03-21 08:00:00   // 由 1647849600 按本地时区转出
ip_addr         = 192.168.1.100
ip_network      = 192.168.0.0/24
strict          = true                  // json(bool@strict)
http_req        = GET /api/users HTTP/1.1
http_status     = 200
user_agent      = Mozilla/5.0
http_method     = POST
port_num        = 8080
serial          = ABC123XYZ
hex_data        = 0x1A2B
base64          = base64data            // 解码后内容
bool_val        = true
```

---

## 🧩 补充示例

以下类型使用独立短样本展示，避免影响同一空格分隔行中的其他字段。

### `_` / `time` / `time_iso` / `kv` / `auto` / `proto_text`

**输入：**

```
SKIP "2023-05-15 07:09:12" 2023-05-15T07:09:12Z solo=1 10.0.0.1 name:x
```

```wpl
package wpl_example {
  rule more_basics {
    (
      _:skip_field,
      time:time_generic",
      time_iso:time_iso8601,
      kv:kv_single,
      auto:auto_val,
      proto_text:proto
    )
  }
}
```

### `kvarr`（原主示例中的类型，单独跑）

**输入：** `name=test`

```wpl
package wpl_example {
  rule ex_kvarr {
    (kvarr(chars@name):kv_data)
  }
}
```

### `kvarr_raw` / `exact_json` / `obj` / `array*` / `xml`

**输入：**

```
a=1,b=two
```

```wpl
package wpl_example {
  rule ex_kvarr_raw { (kvarr_raw:kv_raw) }
}
```

**输入：** `{}` / `{"k":"v"}` / `[1,2,3]` / `[10,20]` / `["x","y"]` / `<root><k>v</k></root>`

```wpl
package wpl_example {
  rule ex_exact_json { (exact_json:exact_j) }
  rule ex_obj        { (obj:obj_val) }
  rule ex_array      { (array:arr_val) }
  rule ex_array_d    { (array/digit:arr_digit) }
  rule ex_array_c    { (array/chars:arr_chars) }
  rule ex_xml        { (xml(chars@k):xml_data) }
}
```

（验证时每个 rule 配一条对应 `sample.dat`，或拆成多个 `models/wpl/<名>/` 目录。）

### `bad_json`

**输入：** `{"broken":`

```wpl
package wpl_example {
  rule ex_bad_json {
    (bad_json:bad_j)
  }
}
```

---

## 📖 类型详解

### 基础类型

#### 1. peek_symbol - 预读符号
```wpl
peek_symbol(peek_symbol):peek_sym
```
- **作用**：预读匹配，不消费输入
- **用途**：向前查看。后面的字段看到的仍是同一段文本

#### 2. symbol - 精确匹配符号
```wpl
symbol(peek_symbol):sym
```
- **作用**：精确匹配指定字符串，并消费这段文本
- **和 peek 连用**：peek 不消费，所以这里再匹配同一个 `peek_symbol`

#### 3. bool - 布尔值
```wpl
bool:bool_val
```
- **匹配**：`true` 或 `false`
- **注意**：同组内须放最后

#### 4. chars - 字符串
```wpl
chars:quoted_str"
```
- **格式**：支持引号包裹 `"hello"` 或裸字符串 `hello`

#### 5. digit - 整数
```wpl
digit:integer
```

#### 6. float - 浮点数
```wpl
float:float_val
```

#### `_` - 忽略
```wpl
_:skip_field
```
- 消费但不输出（见补充示例）

---

### 时间类型

#### time_3339 / time_2822 / time/clf / time_timestamp
```wpl
time_3339:time_iso
time_3339:time_rfc3339
time_2822:time_rfc2822"          // 含空格时加引号
time/clf:time_clf<[,]>
time_timestamp:timestamp
```

#### time / time_iso（补充）
```wpl
time:time_generic"               // "2023-05-15 07:09:12"
time_iso:time_iso8601            // 2023-05-15T07:09:12Z
```

---

### 网络类型

```wpl
ip:ip_addr
ip_net:ip_network
port:port_num
```
- `port` 按整数解析，不校验 1–65535

---

### 结构化类型

```wpl
json(bool@strict):json_data
kvarr(chars@name):kv_data        // 见补充
kv:kv_single
kvarr_raw:kv_raw
exact_json:exact_j
bad_json:bad_j
obj:obj_val
array:arr_val
array/digit:arr_digit
array/chars:arr_chars
xml(chars@k):xml_data
```

---

### 协议类型 / 编码 / sn / 推断

```wpl
http/request:http_req"
http/status:http_status
http/agent:user_agent"
http/method:http_method"
hex:hex_data
base64:base64_data
sn:serial
proto_text:proto
auto:auto_val
```

---

## 💡 使用建议

### 学习路径

1. **第一步**：先理解基础类型（`digit`、`chars`、`ip`）
2. **第二步**：掌握时间类型（根据日志格式选择）
3. **第三步**：学习结构化类型（`json`、`kvarr`）
4. **第四步**：了解协议类型（`http/*`）

### 实战建议

- **先看主示例**：多数常用类型的输入/规则对照仍在上面
- **缺的再看补充**：`_`、`time`、`xml`、`array`、`kvarr_raw` 等
- **本机验证**：用 `wpadm rule parse`，见 [12-checker-guide.md](./12-checker-guide.md#给规则作者的-cli)

### 常见组合

```wpl
// Web 日志
(ip, time/clf<[,]>, http/request", http/status, digit)

// API 日志
(time_3339, chars, json(chars@user, digit@code))

// 防火墙日志
(ip, port, time, kvarr)
```

---

## 🔗 相关文档

- **快速入门**：[01-quickstart.md](./01-quickstart.md) - 5 分钟上手
- **核心概念**：[03-core-concepts.md](./03-core-concepts.md) - 深入理解类型系统
- **实战指南**：[05-practical-guide.md](./05-practical-guide.md) - 按任务查找解决方案
- **语言参考**：[07-language-reference.md](./07-language-reference.md) - 完整类型列表
- **函数参考**：[08-functions-reference.md](./08-functions-reference.md) - 所有函数详解

---

## 📌 快速导航

| 我想... | 查看章节 |
|---------|---------|
| 查看原主示例 | [完整示例](#-完整示例) |
| 查看补齐的类型 | [补充示例](#-补充示例) |
| 了解某个类型详情 | [类型详解](#-类型详解) |
| 学习如何使用 | [使用建议](#-使用建议) |

---

**提示**：主示例已按 wpadm 0.42 跑通；补充示例可按单类型单独验证。
