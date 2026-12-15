# OML 函数参考

本文档只列出 `wp-motor/crates/wp-oml/src/parser` 当前解析实现真正支持的内置函数、内置表达式和管道函数。

> 说明：
> 1. `match` 条件函数单独整理在 [functions/match_functions.md](./functions/match_functions.md)
> 2. 隐私管道的参数见 [functions/privacy_pipes.md](./functions/privacy_pipes.md)
> 3. 管道表达式既可以写成 `pipe read(x) | ...`，也可以省略 `pipe` 写成 `read(x) | ...`

---

## 速查

### 内置表达式 / 内置函数

| 名称 | 说明 | 示例 |
|------|------|------|
| `calc(...)` | 显式数值表达式 | `score = calc(read(cpu) * 0.7 + read(mem) * 0.3) ;` |
| `lookup_nocase(...)` | 基于静态 object 的忽略大小写查表 | `score = lookup_nocase(score_map, read(status), 40.0) ;` |
| `Now::time()` | 当前时间 | `event_time = Now::time() ;` |
| `Now::date()` | 当前日期，返回 `YYYYMMDD` 数字 | `today = Now::date() ;` |
| `Now::hour()` | 当前小时，返回 `YYYYMMDDHH` 数字 | `hour = Now::hour() ;` |
| `access_direct(src, dst)` | 判断访问方向（`L2L`/`L2W`/`W2L`/`W2W`） | `dir = access_direct(read(sip), read(dip)) | on_fail('unknown') ;` |

### 管道函数

| 分类 | 名称 | 示例 |
|------|------|------|
| 访问 | `nth(index)` | `first = read(items) | nth(0) ;` |
| 访问 | `get(name)` | `code = read(obj) | get(code) ;` |
| 条件 | `starts_with('prefix')` | `secure = read(url) | starts_with('https:') ;` |
| 映射 | `map_to(value)` | `flag = read(level) | starts_with('ERROR') | map_to(true) ;` |
| 编解码 | `base64_encode` | `encoded = read(msg) | base64_encode ;` |
| 编解码 | `base64_decode([EncodeType])` | `decoded = read(msg) | base64_decode(Utf8) ;` |
| 编解码 | `hex_decode` | `text = read(raw) | hex_decode ;` |
| 转义 | `html_escape` | `safe = read(html) | html_escape ;` |
| 转义 | `html_unescape` | `raw = read(html) | html_unescape ;` |
| 转义 | `str_escape` | `escaped = read(message) | str_escape ;` |
| 转义 | `json_escape` | `escaped = read(text) | json_escape ;` |
| 转义 | `json_unescape` | `raw = read(text) | json_unescape ;` |
| 时间 | `Time::to_ts([zone])` | `ts = read(time) | Time::to_ts ;` |
| 时间 | `Time::to_ts_ms([zone])` | `ts = read(time) | Time::to_ts_ms ;` |
| 时间 | `Time::to_ts_us([zone])` | `ts = read(time) | Time::to_ts_us ;` |
| 时间 | `Time::to_ts_zone(zone, unit)` | `ts = read(time) | Time::to_ts_zone(0, ms) ;` |
| 时间 | `Time::from_ts([zone])` | `t = read(ts) | Time::from_ts(0) ;` |
| 时间 | `Time::from_ts_ms([zone])` | `t = read(ts_ms) | Time::from_ts_ms(0) ;` |
| 时间 | `Time::from_ts_us([zone])` | `t = read(ts_us) | Time::from_ts_us(0) ;` |
| 转换 | `to_json` | `payload = read(arr) | to_json ;` |
| 转换 | `to_str` | `ip_s = read(ip) | to_str ;` |
| 转换 | `ip4_to_int` | `ip_i = read(src_ip) | ip4_to_int ;` |
| 转换 | `ip_to_biguint` | `ip_num = read(src_ip) | ip_to_biguint ;` |
| 网络 | `intranet_ip` | `side = read(src_ip) | intranet_ip | on_fail('unknown') ;` |
| 网络 | `intranet_replace([替换值])` | `mask_ip = read(src_ip) | intranet_replace ;` |
| 控制 | `on_fail('值')` | `side = read(src_ip) | intranet_ip | on_fail('unknown') ;` |
| 隐私 | `mask(kind, ...)` | `mail = read(mail) | mask(mail) ;` |
| 隐私 | `mask_text(kind, ...)` | `line = read(msg) | mask_text(pii) ;` |
| 隐私 | `hash([algo], ...)` | `user = read(user) | hash() ;` |
| 隐私 | `tokenize(...)` | `session = read(session) | tokenize() ;` |
| 隐私 | `remove` | `secret = read(secret) | remove ;` |
| 提取 | `path([name|path])` | `file = read(path) | path(name) ;` |
| 提取 | `url([domain|host|uri|path|params])` | `host = read(url) | url(host) ;` |
| 控制 | `skip_empty` | `v = read(maybe_empty) | skip_empty ;` |
| 文本 | `extract_main_word` | `kw = read(msg) | extract_main_word ;` |
| 文本 | `extract_subject_object` | `info = read(msg) | extract_subject_object ;` |

---

## 内置表达式 / 内置函数

### `calc(...)`

显式执行数值计算。

**语法**

```oml
calc(<expr>)
```

**当前实现支持**

- 运算符：`+ - * / %`
- 一元负号：`-x`
- 括号分组
- 数学函数：`abs(...)`、`round(...)`、`floor(...)`、`ceil(...)`
- 操作数：数值字面量、`read(...)`、`take(...)`、`@field`

**类型规则**

- `+ - *`：任一操作数为浮点时结果为 `float`，否则为 `digit`
- `/`：结果总是 `float`
- `%`：只接受整数操作数，结果为 `digit`

**失败行为**

以下情况都会得到 `ignore`：

- 除零
- 字段缺失
- 非数值输入
- 整数溢出
- `NaN` / `inf`
- 对浮点数使用 `%`

**示例**

```oml
risk_score : float = calc(read(cpu) * 0.7 + read(mem) * 0.3) ;
delta : digit = calc(read(cur) - read(prev)) ;
bucket : digit = calc(read(uid) % 16) ;
error_pct : digit = calc(round((read(err_cnt) * 100) / read(total_cnt))) ;
```

更多说明见 [functions/calc.md](./functions/calc.md)。

---

### `lookup_nocase(...)`

基于 `static` 中定义的 object 做忽略大小写查表。

**语法**

```oml
lookup_nocase(<dict_symbol>, <key_expr>, <default_expr>)
```

**参数**

- `dict_symbol`：静态 object 的符号名
- `key_expr`：待查 key，常见写法是 `read(status)`
- `default_expr`：未命中时返回的默认值

**当前实现特点**

- 第 1 个参数必须是静态符号名
- 第 2、3 个参数可继续嵌套 `lookup_nocase`、`read/take`、无前缀 pipe、SQL 字面量、值字面量、`Now::*`、静态符号
- 查找前会对 key 做 `trim + lowercase`

**示例**

```oml
static {
    score_map = object {
        error = float(90.0);
        warning = float(70.0);
        success = float(20.0);
    };
}

risk_score : float = lookup_nocase(score_map, read(status), 40.0) ;
```

更多说明见 [functions/lookup_nocase.md](./functions/lookup_nocase.md)。

---

### `Now::time()`

返回当前时间。

```oml
event_time : time = Now::time() ;
```

---

### `Now::date()`

返回当前日期，格式为 `YYYYMMDD`。

```oml
today : digit = Now::date() ;
```

---

### `Now::hour()`

返回当前小时，格式为 `YYYYMMDDHH`。

```oml
current_hour : digit = Now::hour() ;
```

---

### `access_direct(src, dst)`

组合 src/dst 两个 IP 的内外归属得到访问方向，返回 `L2L`/`L2W`/`W2L`/`W2W`。

**语法**
```oml
direction = access_direct(read(sip), read(dip)) ;
direction = access_direct(read(sip), read(dip)) | on_fail('unknown') ;
```

**说明**
- 内/外判定使用内网网段知识（`knowdb.toml` 的 `[intranet_nets]` 节），结果标签是 `LAN` / `WAN`，不是 `intranet` / `internet`
- src/dst 缺失或非法输出 `Ignore`，可用管道 `| on_fail('unknown')` 兜底
- 支持 IPv4 + IPv6

**示例**
```oml
name : example_access_direct
---
sip : ip = take() ;
dip : ip = take() ;
direction = access_direct(read(sip), read(dip)) | on_fail('unknown') ;

// 内网→内网: "L2L"；内网→外网: "L2W"；外网→内网: "W2L"；外网→外网: "W2W"
// src/dst 缺失: "unknown"
```

---

## 管道函数

### 基本写法

```oml
result = pipe read(field) | function1 | function2(param) ;
result = read(field) | function1 | function2(param) ;
```

管道起点可以是：

- `read(...)` / `take(...)`，包括 `read(字段) { _ : ... }` 这种带默认值的写法
- `@field`。顶层右值以 `@` 开头时必须保留 `pipe`，写成 `pipe @field | ...`。`read` / `take` 可以省略 `pipe`
- `object { ... }`、`array { ... }`、`match ... { ... }`
- `fmt(...)`、`collect ...`、`calc(...)`、`lookup_nocase(...)`
- `access_direct(src, dst)`（如 `access_direct(a, b) | on_fail('x')`）
- `Now::time()` / `Now::date()` / `Now::hour()`
- 值字面量，如 `chars(hello) | mask(text)`
- 已经声明过的 static 符号

`select ... where ...` 也在管道源候选列表里。当前 `oml_sql` 会一直读到分号，分号前的 `|` 会进 WHERE 文本，所以不要写成 `select ... | 管道 ;`。需要先查询再转换时，先把查询结果赋给字段，再对该字段接管道。

未声明的裸标识符不能当作管道起点。

---

## 访问类

### `nth(index)`

读取数组中的第 `index` 个元素。下标越界，或输入不是数组时，保留原值，不变成 `ignore`。

```oml
first_item = read(items) | nth(0) ;
```

### `get(name)`

从对象或嵌套结构中按键读取值；参数由实现里的 `take_key` 解析，因此常见的路径样式如 `a/b/c` 也可直接写入。输入不是对象，或路径各段都取不到时，保留原值。多段路径上，某一前缀缺失或中间层不是对象时，实现仍会在当前对象上继续试后面的键，因此可能取到同级其它键，而不一定整段失败。

```oml
status = read(obj) | get(status) ;
nested = read(obj) | get(one/two) ;
```

### `path([name|path])`

提取路径中的指定部分。

```oml
file_name = read(file_path) | path(name) ;
dir_path = read(file_path) | path(path) ;
```

### `url([domain|host|uri|path|params])`

提取 URL 中的指定部分。

```oml
host = read(url) | url(host) ;
path_only = read(url) | url(path) ;
query = read(url) | url(params) ;
```

---

## 条件 / 映射类

### `starts_with('prefix')`

仅当输入字符串以前缀开头时保留原值，否则返回 `ignore`。

```oml
https_only = read(url) | starts_with('https:') ;
```

### `map_to(value)`

将非 `ignore` 输入映射成一个固定值。

参数类型当前支持：

- `bool`
- 整数
- 浮点数
- 单引号字符串

```oml
is_error = read(level) | starts_with('ERROR') | map_to(true) ;
bucket = read(status) | starts_with('5') | map_to(500) ;
```

---

## 编解码 / 转义类

### `base64_encode`

```oml
encoded = read(message) | base64_encode ;
```

### `base64_decode([EncodeType])`

括号参数可省略；省略时默认按 `Utf8` 处理。

```oml
decoded = read(payload) | base64_decode() ;
decoded_gbk = read(payload) | base64_decode(Gbk) ;
```

`EncodeType` 以实现中的枚举为准，常见值包括 `Utf8`、`Gbk`、`Ascii`、`Imap` 等。

### `hex_decode`

无参数。把十六进制字符串还原成 UTF-8 文本。非法十六进制，或解码结果不是合法 UTF-8，或输入不是字符串时，保留原值，管道继续。

```oml
text = read(raw) | hex_decode ;
```

### `html_escape`

```oml
safe_html = read(raw_html) | html_escape ;
```

### `html_unescape`

```oml
raw_html = read(encoded_html) | html_unescape ;
```

### `str_escape`

```oml
escaped = read(message) | str_escape ;
```

### `json_escape`

```oml
escaped = read(message) | json_escape ;
```

### `json_unescape`

```oml
raw = read(message) | json_unescape ;
```

---

## 时间转换类

未写 `zone` 时按东 8 区解释。`zone` 是整点小时，正东负西，`0` 表示 UTC，解析期要求 `-23` 到 `23`，超出或不是整数则解析失败。输入类型不符，或时间戳越界时，保留原值。

### `Time::to_ts([zone])`

转为秒级时间戳。

```oml
// 默认东8区
ts = read(event_time) | Time::to_ts ;
ts_utc = read(event_time) | Time::to_ts(0) ;
```

### `Time::to_ts_ms([zone])`

转为毫秒级时间戳。

```oml
// 默认东8区
ts = read(event_time) | Time::to_ts_ms ;
ts_utc = read(event_time) | Time::to_ts_ms(0) ;
```

### `Time::to_ts_us([zone])`

转为微秒级时间戳。

```oml
// 默认东8区
ts = read(event_time) | Time::to_ts_us ;
ts_utc = read(event_time) | Time::to_ts_us(0) ;
```

### `Time::to_ts_zone(zone, unit)`

按指定时区和单位转换时间戳。与 `Time::to_ts(zone)` / `Time::to_ts_ms(zone)` / `Time::to_ts_us(zone)` 等价。

`unit` 当前支持：

- `s`
- `ss`
- `ms`
- `us`

```oml
utc_ms = read(event_time) | Time::to_ts_zone(0, ms) ;
local_s = read(event_time) | Time::to_ts_zone(8, s) ;
```

### `Time::from_ts([zone])`

秒级时间戳还原为时间。`Time::to_ts` 的逆操作。

```oml
// 默认东8区
t = read(ts) | Time::from_ts ;
t_utc = read(ts) | Time::from_ts(0) ;
```

### `Time::from_ts_ms([zone])`

毫秒级时间戳还原为时间。`Time::to_ts_ms` 的逆操作。

```oml
// 默认东8区
t = read(ts_ms) | Time::from_ts_ms ;
t_utc = read(ts_ms) | Time::from_ts_ms(0) ;
```

### `Time::from_ts_us([zone])`

微秒级时间戳还原为时间。`Time::to_ts_us` 的逆操作。

```oml
// 默认东8区
t = read(ts_us) | Time::from_ts_us ;
t_utc = read(ts_us) | Time::from_ts_us(0) ;
```

---

## 转换 / 控制类

### `to_json`

```oml
payload = read(arr) | to_json ;
```

### `to_str`

```oml
ip_text = read(src_ip) | to_str ;
```

### `ip4_to_int`

把 IPv4 转成 64 位整数。已经是 IPv4，或是可解析的 IPv4 字符串，都会转换。IPv6、空字符串、无法解析的字符串得到空结果。其它类型原样通过。新脚本做范围查询时用 `ip_to_biguint`。

```oml
ip_num = read(src_ip) | ip4_to_int ;
```

### `ip_to_biguint`

把 IPv4 / IPv6 编成任意精度无符号整数（字段类型 `BigInt`）。IPv4 落在 `0 .. 2^32 - 1`，IPv6 先取 128 位整数再加 `2^128`，两族区间不重叠。

输入须为 IP。空值、空白字符串、`Null`、`Ignore` 得到空结果且不报错；其它非 IP 类型报错并得到空结果，后续 SQL 会跳过。

```oml
ip_num = read(src_ip) | ip_to_biguint ;
```

### `intranet_ip`

判断地址是否落在内网网段（`knowdb.toml` 的 `[intranet_nets]`）。内网返回 `LAN`，公网返回 `WAN`，支持 IPv4 和 IPv6。可解析的字符串会先转成 IP。

空字符串、非法 IP、`Null`、`Ignore` 返回 `Ignore`。其它类型原样通过。`Ignore` 可用 `| on_fail('unknown')` 换成兜底字符串；成功的 `LAN` / `WAN` 不会被 `on_fail` 改写。

```oml
side = read(src_ip) | intranet_ip | on_fail('unknown') ;
```

### `intranet_replace([替换值])`

只处理已经是 IP 的值（字符串要先用 `: ip` 转成 IP）。内网换成同族占位地址，公网原样。非 IP（含 `Null`、`Ignore`、未转换的字符串）原样通过。

- 不写参数：IPv4 → `192.0.2.1`，IPv6 → `2001:db8::1`
- 显式参数必须是引号里的合法 IP，非法字面量在解析期报错，例如 `intranet_replace('192.0.2.1')`
- 显式替换值与输入地址族不同（IPv4-mapped IPv6 先按 IPv4 归一）→ 运行期诊断，结果为 `Ignore`，不做跨族替换

```oml
mask_ip = read(src_ip) | intranet_replace ;
mask_v4 : ip = read(src_ip) | intranet_replace('192.0.2.1') ;
```

### `on_fail('值')`

输入为 `Ignore` 或 `Null` 时换成给出的字符串，否则原样。参数是引号字符串。

```oml
side = read(src_ip) | intranet_ip | on_fail('unknown') ;
```

### `skip_empty`

下列空值变成 `ignore`，其它值原样透传：

- 空字符串（仅含空白的字符串不算空）
- 整数 `0`
- 浮点 `0.0`
- 空数组
- 空对象

`Null` 和 `Ignore` 不在此列，原样通过。

```oml
city = read(city) | skip_empty ;
```

---

## 文本抽取类

### `extract_main_word`

从文本中提取主词。

```oml
keyword = read(message) | extract_main_word ;
```

### `extract_subject_object`

从文本中提取主客体结构。管道无参数（零参）。OML 里不能打开内部 debug 字段。

```oml
summary = read(message) | extract_subject_object ;
```

---

## 隐私管道

`mask`、`mask_text`、`hash`、`tokenize`、`remove` 写在管道上。`remove` 必须是最后一个算子。密钥与各 kind 的参数见 [functions/privacy_pipes.md](./functions/privacy_pipes.md)。

`mask` / `hash` 使用 `pii_salt`，`tokenize` 使用 `pii_key`，从 `.warp_parse/sec_key.toml` 的 `sec_pii_salt` / `sec_pii_key` 加载。处理量导出为 `oml_privacy_handled_total` 与 `oml_privacy_fragments_total`。

```oml
mail = read(mail) | mask(mail) ;
line = read(message) | mask_text(pii) ;
user = read(user) | hash() ;
session = read(session) | tokenize() ;
secret = read(secret) | remove ;
```

---

## 相关文档

- [06-grammar-reference.md](./06-grammar-reference.md)
- [functions/function_index.md](./functions/function_index.md)
- [functions/match_functions.md](./functions/match_functions.md)
- [functions/privacy_pipes.md](./functions/privacy_pipes.md)
