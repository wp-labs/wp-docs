# OML 完整功能示例

> 一个完整的示例，展示 OML 的所有核心功能

本文档提供一个全面的 OML 示例，涵盖所有核心功能，包括基础操作、内置函数、管道函数、高级匹配等。这是学习和参考 OML 功能的最佳起点。

---

## 📚 快速导航

| 章节 | 内容 |
|------|------|
| [原始数据](#原始数据) | 测试数据 |
| [WPL 解析规则](#wpl-解析规则) | 数据解析规则 |
| [OML 配置](#oml-配置) | 完整的 OML 转换配置 |
| [功能详解](#功能详解) | 每个功能的详细说明 |
| [关键要点](#关键要点) | WPL 与 OML 关联、功能清单 |


---

## 原始数据

```
222.133.52.20 simple_chars 80 192.168.1.10 select_one left 2025-12-29 12:00:00 {"msg":"hello"} "" aGVsbG8gd29ybGQ= ["val1","val2","val3"] /home/user/file.txt http://example.com/path/to/resource?foo=1&bar=2 [{"one":{"two":"nested"}}] foo bar baz qux 500 ext_value_1 ext_value_2 http://localhost:8080/bua/sync/health?a=test 525tab beijing shanghai 10.0.0.1 10.0.0.100 success enabled true sport:8080 dport:9090 details[0]/process_name:proc1 details[1]/process_name:proc2 optional_field:exists source_field:data another_field:value
```

---

## WPL 解析规则

```wpl
package T4 {
    rule case {
        (
            ip:sip,
            chars:simple_chars,
            digit:simple_port,
            ip:simple_ip,
            chars:select_one,
            chars:match_chars,
            time:timestamp_zone,
            json(chars@msg: json_msg),
            chars:empty_chars,
            base64 | (chars:base64),
            array/chars:array_str,
            chars:path,
            chars:url,
            array:obj,
            chars:one,
            chars:two,
            chars:three,
            chars:four,
            digit:num_range,
            chars:extend1,
            chars:extend2,
            chars:html,
            chars:str,
            chars:city1,
            chars:city2,
            ip:src_ip,
            ip:dst_ip,
            chars:status,
            chars:enabled,
            bool:enabled
        )
    }
}
```

**说明**：WPL 规则将原始数据解析为结构化字段，并附加 `rule = T4/case` 标识。

---

## OML 配置

```oml
name : T4
rule : T4/case
---

// static 必须紧跟在 --- 之后、普通赋值之前
static {
    status_score = object {
        success = float(20.0);
        warning = float(70.0);
        error = float(90.0);
    };
}

// ==================== 1. 基础操作 ====================

// 1.1 直接赋值字面量
direct_chars = chars(13);
direct_digit = digit(13);

// 1.2 简单取值
simple_chars = read(simple_chars);
simple_port : digit = read(simple_port);
simple_ip : ip = read(simple_ip);

// 1.3 选择取值（按顺序尝试多个字段）
select_chars = read(option:[select_one, select_two]);

// 1.4 默认值处理（字段不存在时使用默认值）
field_with_default = read(optional_field) { _ : chars(DEFAULT_VALUE) };
version_fallback : chars = read(version) { _ : chars(v1.0.0) };

// 1.5 复制同一字段
// 顶层 read/take 的逗号目标只物化第一个名字，不能写成 a, b = read(x)
name_alias = read(name);
name_copy = read(name);

// 1.6 按优先级读取
useful_field = read(option:[field1, field2]);

// 1.7 take vs read 区别（破坏性 vs 非破坏性）
// take 会移除源字段
field_taken = take(source_field);
// 再次 take 失败
field_taken_again = take(source_field) { _ : chars(already_taken) };
// read 不移除
field_read1 = read(another_field);
// 可重复读取
field_read2 = read(another_field);

// 1.8 批量目标与 keys 收集
// 目标名含 * 才进入批量模式。* = take() 会取走全部字段，
// 放在其它 read 之前会让后面的读取落空，所以这里不用它。
// 以 alert 开头的字段
alert* = take();
// 批量读取后再接管道，remove 若出现必须在管道最后
*_mail = read() | mask(mail);
// keys 收集成一个数组，必须写 collect。无 collect 时 keys 不会被单目标 read/take 使用
path_fields = collect take(keys:[*/path]);
a_name_fields = collect read(keys:[A*/name]);

// ==================== 2. 内置函数 ====================

// 2.1 时间函数
// 获取当前完整时间
current_time = Now::time();
// 获取当前日期（YYYYMMDD）
current_date = Now::date();
// 获取当前小时（YYYYMMDDHH）
current_hour = Now::hour();

// ==================== 3. 数值表达式 ====================

// 3.1 风险分数
risk_score : float = calc(read(simple_port) * 0.1 + 5);

// 3.2 取整百分比
status_pct : digit = calc(round((read(num_range) * 100) / 1000));

// 3.3 分桶
bucket : digit = calc(read(simple_port) % 16);

// ==================== 4. 静态字典与查表 ====================

// 字典 status_score 定义在文件头部的 static 块
status_score_v2 : float = lookup_nocase(status_score, read(status), 40.0);

// ==================== 5. 模式匹配 ====================

// 5.1 单源 match（简单匹配）
match_chars = match read(option:[match_chars]) {
    chars(left) => chars(1);
    chars(middle) => chars(2);
    chars(right) => chars(3);
};

// 5.2 范围判断（in 操作符）
num_range = match read(option:[num_range]) {
    in (digit(0), digit(1000)) => read(num_range);
    _ => digit(0);
};

// 5.3 多源 match（匹配多个字段的组合）
location : chars = match (read(city1), read(city2)) {
    (chars(beijing), chars(shanghai)) => chars(east_region);
    (chars(chengdu), chars(chongqing)) => chars(west_region);
    _ => chars(unknown_region);
};

region_by_ip : chars = match (read(src_ip), read(dst_ip)) {
    (ip(10.0.0.1), ip(10.0.0.100)) => chars(internal);
    _ => chars(external);
};

// 5.4 match 否定条件（! 操作符）
valid_status = match read(status) {
    !chars(error) => chars(ok);
    !chars(failed) => chars(success);
    _ => chars(unknown);
};

// 5.5 布尔类型 match
is_enabled : digit = match read(enabled) {
    bool(true) => digit(1);
    bool(false) => digit(0);
    _ => digit(-1);
};

// 5.6 OR 条件匹配（使用 | 表示备选条件）
city_tier : chars = match read(city1) {
    chars(beijing) | chars(shanghai) | chars(guangzhou) => chars(tier1);
    chars(chengdu) | chars(wuhan) => chars(tier2);
    _ => chars(other);
};

// 5.7 多源 + OR 组合匹配
priority : chars = match (read(city1), read(status)) {
    (chars(beijing) | chars(shanghai), chars(success)) => chars(high);
    (chars(chengdu), chars(success) | chars(pending)) => chars(medium);
    _ => chars(low);
};

// 5.8 忽略大小写多值匹配
status_class = match read(status) {
    iequals_any('success', 'ok', 'done') => chars(good);
    iequals_any('error', 'failed', 'timeout') => chars(bad);
    _ => chars(other);
};

// ==================== 6. 管道函数 ====================

// 6.1 时间转换（zone 可选，默认东8区；正东负西，0 = UTC）
// 秒级（UTC）
timestamp_zone = pipe read(timestamp_zone) | Time::to_ts(0);
// 秒级（默认东8区）
timestamp_s = pipe read(timestamp_zone) | Time::to_ts;
// 毫秒级
timestamp_ms = pipe @current_time | Time::to_ts_ms;
// 微秒级
timestamp_us = pipe @current_time | Time::to_ts_us;
// 毫秒级（UTC+8）
timestamp_zone_8 = pipe @current_time | Time::to_ts_ms(8);

// 时间戳还原（与 to_ts* 互为逆操作，需使用相同 zone）
// 毫秒时间戳 → 时间（默认东8区）
restored = pipe read(timestamp_ms) | Time::from_ts_ms;
// UTC
restored_utc = pipe read(timestamp_ms) | Time::from_ts_ms(0);

// 6.2 编码/解码
// Base64 解码
base64_decoded = pipe read(base64) | base64_decode(Utf8);
// Base64 编码
base64_encoded = pipe read(base64) | base64_encode;

// 6.3 转义/反转义
// HTML 转义
html_escaped = pipe read(html) | html_escape;
// HTML 反转义
html_unescaped = pipe read(html) | html_unescape;
// JSON 转义
json_escaped = pipe read(json_escape) | json_escape;
// JSON 反转义
json_unescaped = pipe @json_escaped | json_unescape;
// 字符串转义
str_escaped = pipe read(str) | str_escape;

// 6.4 数据转换
// 转为字符串
to_str_result = pipe read(str) | to_str;
// 数组转 JSON
array_json = pipe read(array_str) | to_json;
// IPv4 转整数
ip_to_int = pipe read(simple_ip) | ip4_to_int;

// 6.5 集合操作
// 获取数组第 0 个元素
array_first = pipe read(array_str) | nth(0);
// 对象嵌套取值
obj_nested = pipe read(obj) | nth(0) | get(one/two);

// 6.6 数据提取
// 提取文件名
file_name = pipe read(path) | path(name);
// 提取文件路径
file_path = pipe read(path) | path(path);
// 提取 URL domain
url_domain = pipe read(url) | url(domain);
// 提取 URL host
url_host = pipe read(url) | url(host);
// 提取 URL uri
url_uri = pipe read(url) | url(uri);
// 提取 URL path
url_path = pipe read(url) | url(path);
// 提取 URL params
url_params = pipe read(url) | url(params);

// 6.7 其他管道函数
// 跳过空值
skip_empty_result = pipe read(empty_chars) | skip_empty;

// 6.8 省略 pipe 关键字
// read/take 开头可以省略。以 @ 开头必须写 pipe @字段 | ...
simple_transform = read(data) | to_json;
// 链式调用
chained_ops = read(array_data) | nth(0) | to_str;
// 简化写法
url_extract = read(url_field) | url(domain);

// 6.9 链式管道操作
nested_extract = pipe read(complex_obj) | nth(0) | get(level1/level2/level3);
multi_transform = pipe read(raw_data) | base64_decode(Utf8) | to_json;

// ==================== 7. 字符串操作 ====================

// 7.1 字符串格式化（fmt 函数）
splice = fmt("{one}:{two}|{three}:{four}", read(one), read(two), read(three), read(four));

// ==================== 8. 对象与数组 ====================

// 8.1 对象创建（聚合多个字段）
extends = object {
    // 展开源对象；缺失或不是对象时不写键
    * = read(metric);
    // 具名成员按自己的名字读取，并覆盖展开结果里的同名键
    extend1, extend2 = read();
    tenant_id = read(option:[tenant_id]);
};

// 8.2 数组收集（collect）
collected_ports : array = collect read(keys:[sport, dport, extra_port]);
// 支持通配符收集
wildcard_items : array = collect take(keys:[details[*]/process_name]);

// 8.3 对象数组（array 字面量）
signatures = array {
    object { signer = read(process_sign); };
    object { signer = read(process_parent_sign); };
};

// 8.4 嵌套对象（object 子项支持嵌套 object / array）
roles_obj = object {
    source = object { entity_type = chars(host); };
    tags = array { chars(web); chars(proxy); };
};
```

---

## 功能详解

### 1. 基础操作

#### 1.1 字面量赋值
直接创建常量值：
```oml
direct_chars = chars(13);
direct_digit = digit(13);
```

#### 1.2 简单取值
从输入数据读取字段：
```oml
simple_chars = read(simple_chars);
// 显式类型转换
simple_port : digit = read(simple_port);
simple_ip : ip = read(simple_ip);
```

#### 1.3 选择取值
按优先级尝试多个字段：
```oml
select_chars = read(option:[select_one, select_two]);
// 先尝试 select_one，不存在则尝试 select_two
```

#### 1.4 默认值处理
字段不存在时使用默认值：
```oml
field_with_default = read(optional_field) { _ : chars(DEFAULT_VALUE) };
version_fallback : chars = read(version) { _ : chars(v1.0.0) };
```

#### 1.5 复制同一字段
顶层 `read` / `take` 遇到逗号目标时只物化第一个名字。`a, b = read(x)` 不会给 `b` 赋值。多列展开只用于 `select`。同一字段要复制两份时，各写一条：
```oml
name_alias = read(name);
name_copy = read(name);
```

#### 1.6 按优先级读取
`option` 从左到右取第一个有值的字段。`_` 的安全名是 `_`，写在逗号列表第一位时，后面的目标不会被 `read` / `take` 求值。
```oml
useful_field = read(option:[field1, field2]);
```

#### 1.7 take vs read
- `take`：破坏性读取，移除源字段
- `read`：非破坏性读取，保留源字段

```oml
// 源字段被移除
field_taken = take(source_field);
// 失败
field_taken_again = take(source_field) { _ : chars(already_taken) };

// 源字段保留
field_read1 = read(another_field);
// 可以再次读取
field_read2 = read(another_field);
```

#### 1.8 批量目标与 keys 收集
目标名里含 `*` 才进入批量模式。`all_fields = take()` 只是按目标名读取字段 `all_fields`。`keys` 要配 `collect` 才会按通配符收成数组；单独的 `read(keys:[...])` / `take(keys:[...])` 不会使用这份列表。
```oml
// * = take() 会取走全部字段，应放在其它 read 之后
alert* = take();
*_mail = read() | mask(mail);
path_fields = collect take(keys:[*/path]);
a_name_fields = collect read(keys:[A*/name]);
```

---

### 2. 内置函数

时间相关函数：
```oml
// 2025-12-29 12:00:00
current_time = Now::time();
// 20251229
current_date = Now::date();
// 2025122912
current_hour = Now::hour();
```

---

### 3. 数值表达式

使用 `calc(...)` 直接做算术：

```oml
risk_score : float = calc(read(simple_port) * 0.1 + 5);
status_pct : digit = calc(round((read(num_range) * 100) / 1000));
bucket : digit = calc(read(simple_port) % 16);
```

**说明**：
- 支持 `+ - * / %` 与 `abs/round/floor/ceil`
- 可以混合字段和常量
- `/` 返回 `float`，`%` 仅支持整数
- 除零、字段缺失、非数值输入、整数溢出、`NaN/inf` 都会得到 `ignore`

---

### 4. 静态字典与查表

```oml
static {
    status_score = object {
        success = float(20.0);
        warning = float(70.0);
        error = float(90.0);
    };
}

status_score_v2 : float = lookup_nocase(status_score, read(status), 40.0);
```

这适合把状态、等级等字符串映射到固定分值，且不区分大小写。完整文件里 `static { ... }` 必须紧跟在 `---` 之后、普通赋值之前；写在赋值后面时整个文件无法加载。

---

### 5. 模式匹配

#### 5.1 单源 match
基于单个字段的值进行匹配：
```oml
match_chars = match read(option:[match_chars]) {
    chars(left) => chars(1);
    chars(middle) => chars(2);
    chars(right) => chars(3);
};
```

#### 5.2 范围判断
使用 `in` 操作符判断范围：
```oml
num_range = match read(option:[num_range]) {
    in (digit(0), digit(1000)) => read(num_range);
    _ => digit(0);
};
```

#### 5.3 多源 match
匹配多个字段的组合（支持 2 个及以上源字段）：
```oml
location : chars = match (read(city1), read(city2)) {
    (chars(beijing), chars(shanghai)) => chars(east_region);
    (chars(chengdu), chars(chongqing)) => chars(west_region);
    _ => chars(unknown_region);
};
```

#### 5.4 否定条件
使用 `!` 操作符进行否定匹配：
```oml
valid_status = match read(status) {
    !chars(error) => chars(ok);
    !chars(failed) => chars(success);
    _ => chars(unknown);
};
```

#### 5.5 布尔类型 match
匹配布尔值：
```oml
is_enabled : digit = match read(enabled) {
    bool(true) => digit(1);
    bool(false) => digit(0);
    _ => digit(-1);
};
```

#### 5.6 OR 条件匹配
使用 `|` 分隔多个备选条件，任一匹配即成功：
```oml
city_tier : chars = match read(city1) {
    chars(beijing) | chars(shanghai) | chars(guangzhou) => chars(tier1);
    chars(chengdu) | chars(wuhan) => chars(tier2);
    _ => chars(other);
};
```

#### 5.7 多源 + OR 组合匹配
多源 match 的每个条件位置都支持 OR：
```oml
priority : chars = match (read(city1), read(status)) {
    (chars(beijing) | chars(shanghai), chars(success)) => chars(high);
    (chars(chengdu), chars(success) | chars(pending)) => chars(medium);
    _ => chars(low);
};
```

#### 5.8 忽略大小写多值匹配

```oml
status_class = match read(status) {
    iequals_any('success', 'ok', 'done') => chars(good);
    iequals_any('error', 'failed', 'timeout') => chars(bad);
    _ => chars(other);
};
```

---

### 6. 管道函数

#### 6.1 时间转换
```oml
// 秒级（UTC）
timestamp_zone = pipe read(timestamp_zone) | Time::to_ts(0);
// 秒级（默认东8区）
timestamp_s = pipe read(timestamp_zone) | Time::to_ts;
// 毫秒级
timestamp_ms = pipe @current_time | Time::to_ts_ms;
// 微秒级
timestamp_us = pipe @current_time | Time::to_ts_us;
// 毫秒级（UTC+8）
timestamp_zone_8 = pipe @current_time | Time::to_ts_ms(8);

// 时间戳还原（与 to_ts* 互为逆操作，需使用相同 zone）
// 毫秒时间戳 → 时间（默认东8区）
restored = pipe read(timestamp_ms) | Time::from_ts_ms;
// UTC
restored_utc = pipe read(timestamp_ms) | Time::from_ts_ms(0);
```

#### 6.2 编码/解码
```oml
base64_decoded = pipe read(base64) | base64_decode(Utf8);
base64_encoded = pipe read(base64) | base64_encode;
```

#### 6.3 转义/反转义
```oml
html_escaped = pipe read(html) | html_escape;
html_unescaped = pipe read(html) | html_unescape;
json_escaped = pipe read(json_escape) | json_escape;
json_unescaped = pipe @json_escaped | json_unescape;
str_escaped = pipe read(str) | str_escape;
```

#### 6.4 数据转换
```oml
to_str_result = pipe read(str) | to_str;
array_json = pipe read(array_str) | to_json;
ip_to_int = pipe read(simple_ip) | ip4_to_int;
```

#### 6.5 集合操作
```oml
// 获取第 0 个元素
array_first = pipe read(array_str) | nth(0);
// 嵌套取值
obj_nested = pipe read(obj) | nth(0) | get(one/two);
```

#### 6.6 数据提取
```oml
// file.txt
file_name = pipe read(path) | path(name);
// /home/user
file_path = pipe read(path) | path(path);
// example.com
url_domain = pipe read(url) | url(domain);
// example.com
url_host = pipe read(url) | url(host);
// /path/to/resource?foo=1&bar=2
url_uri = pipe read(url) | url(uri);
// /path/to/resource
url_path = pipe read(url) | url(path);
// foo=1&bar=2
url_params = pipe read(url) | url(params);
```

#### 6.7 控制函数
```oml
// 跳过空值
skip_empty_result = pipe read(empty_chars) | skip_empty;
```

#### 6.8 简化语法
以 `read` / `take` 开头时可以省略 `pipe`。以 `@` 开头时必须写成 `pipe @字段 | ...`，否则顶层赋值窥视不到标识符。
```oml
simple_transform = read(data) | to_json;
chained_ops = read(array_data) | nth(0) | to_str;
url_extract = read(url_field) | url(domain);
```

#### 6.9 链式操作
```oml
nested_extract = pipe read(complex_obj) | nth(0) | get(level1/level2/level3);
multi_transform = pipe read(raw_data) | base64_decode(Utf8) | to_json;
```

---

### 7. 字符串操作

格式化字符串：
```oml
splice = fmt("{one}:{two}|{three}:{four}", read(one), read(two), read(three), read(four));
// 输出：foo:bar|baz:qux
```

---

### 8. 对象与数组

#### 8.1 对象创建
聚合多个字段为对象：
```oml
extends = object {
    // 展开源对象；缺失或不是对象时不写键
    * = read(metric);
    // 具名成员按自己的名字读取，并覆盖展开结果里的同名键
    extend1, extend2 = read();
    tenant_id = read(option:[tenant_id]);
};
```

#### 8.2 数组收集
收集多个字段为数组：
```oml
collected_ports : array = collect read(keys:[sport, dport, extra_port]);
// 输出：[8080, 9090, ...]

wildcard_items : array = collect take(keys:[details[*]/process_name]);
// 输出：["proc1", "proc2"]
```

#### 8.3 对象数组
直接构造对象字面量数组（`array { ... }`）：
```oml
signatures = array {
    object { signer = read(process_sign); };
    object { signer = read(process_parent_sign); };
};
// 输出：[{"signer":"Microsoft Windows"}, {"signer":"Microsoft Windows Publisher"}]
```

#### 8.4 嵌套对象
`object` 子项可以是嵌套 `object` 或 `array` 字面量：
```oml
roles_obj = object {
    source = object {
        entity_type = chars(host);
        host = object {
            id = read(asset_id);
            name = read(computer_name);
        };
    };
    tags = array {
        chars(web);
        chars(proxy);
    };
};
// 输出：{"source":{"entity_type":"host","host":{"id":"...","name":"..."}},"tags":["web","proxy"]}
```

---

## 关键要点

### WPL 与 OML 关联

```
原始数据
    ↓
[WPL 解析] → 生成结构化数据 + rule 标识
    ↓
数据携带: rule = "T4/case"
    ↓
[查找匹配的 OML] → 匹配 rule 字段
    ↓
[执行 OML 转换] → 应用本示例的转换逻辑
    ↓
输出到 Sink
```

**关键**：OML 的 `rule : T4/case` 与 WPL 的 `package T4 { rule case { ... } }` 对应。

### 功能覆盖清单

- ✅ 基础操作：字面量、取值、默认值、通配符
- ✅ 内置函数：时间函数
- ✅ 数值表达式：`calc(...)`、取整、分桶、比例计算
- ✅ 静态字典查表：`lookup_nocase(...)`
- ✅ 模式匹配：单源、多源（任意数量）、范围、否定、布尔、OR 条件、`iequals_any(...)`
- ✅ 管道函数：时间、编解码、转义、转换、集合、提取
- ✅ 字符串操作：格式化
- ✅ 对象与数组：聚合、收集

---

## 下一步

- [快速入门](./01-quickstart.md) - 学习基础语法
- [核心概念](./02-core-concepts.md) - 理解设计理念
- [实战指南](./03-practical-guide.md) - 查找具体任务的解决方案
- [函数参考](./04-functions-reference.md) - 查阅所有可用函数
- [集成指南](./05-integration.md) - 了解如何集成到数据流

---

**提示**：这个示例是学习 OML 的最佳参考，建议收藏并在实际使用时对照查阅。
