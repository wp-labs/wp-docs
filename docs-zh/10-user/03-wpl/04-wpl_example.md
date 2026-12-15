# WPL 解析示例

本文档整理了 WPL 语言中各种数据解析的示例，包括测试数据、解析规则和预期结果，用于学习和参考。

## 目录

1. [基础类型解析](#基础类型解析)
2. [时间格式解析](#时间格式解析)
3. [网络数据解析](#网络数据解析)
4. [JSON 数据解析](#json-数据解析)
5. [协议解析](#协议解析)
6. [字段管道（Field Pipes）示例](#字段管道field-pipes示例)
7. [复杂组合示例](#复杂组合示例)

## 基础类型解析

### 1. 数字解析

**解析规则**:
```wpl
digit
```

**带名称的数字解析**:
```wpl
digit:length
digit:id
digit:port
```

**测试数据**:
```
200
368
190
34616
```

**预期结果**:
```
length: 200
port: 8080
id: 12345
```

### 2. 字符串解析

**解析规则**:
```wpl
chars
```

**带名称的字符串解析**:
```wpl
chars:dev-name
chars:http_referer
chars:user-agent
```

**测试数据**:
```
nginx-server
https://www.example.com
curl/7.68.0
```

**预期结果**:
```
dev-name: "nginx-server"
http_referer: "https://www.example.com"
user-agent: "curl/7.68.0"
```

### 3. 忽略字段、定界与分隔符

`_` 是忽略类型，不是下划线分隔符。连续忽略多个字段写成 `N*_`。

`<[,]>` 是括号定界（起点 `[`，终点 `]`），不是逗号分隔符。引号定界写成字段后的 `"`。

空格分隔符是 `\s`（恰好一个空格）。`\S` 匹配空白（空格或制表符）。

```wpl
// 忽略 1 个字段
_
// 忽略 2 个字段
2*_
// 读出方括号里的时间
time<[,]>
// 读出引号里的字符串
chars"
// 该字段以空格结束
chars\s
```

**示例用法**:
```wpl
(ip, 2*_, time, chars)
```

## 时间格式解析

### 1. CLF (Common Log Format) 时间解析

**解析规则**:
```wpl
time/clf
```

**测试数据**:
```
06/Aug/2019:12:12:19 +0800
```

**预期结果**:
```
2019-08-06 12:12:19  # 转换为标准时间格式
```

**带方括号的时间**:
```
[06/Aug/2019:12:12:19 +0800]
```

**测试示例**:
```wpl
rule test {
    (time/clf)
}
```

### 2. 标准时间格式解析

**解析规则**:
```wpl
time
```

**测试数据示例**:
```
2023-05-15 07:09:12
2023/5/15 15:09:12
```

**预期结果**:
```
time: "2023-05-15 07:09:12"
time: "2023-05-15 15:09:12"
```

## 网络数据解析

### 1. HTTP 请求解析

**解析规则**:
```wpl
http/request
```

**测试数据**:
```
GET /nginx-logo.png HTTP/1.1
```

**预期结果**:
```
http/request: "GET /nginx-logo.png HTTP/1.1"
```

### 2. HTTP 状态码解析

**解析规则**:
```wpl
http/status
```

**测试数据**:
```
200
```

**预期结果**:
```
http/status: 200
```

### 3. HTTP User-Agent 解析

**解析规则**:
```wpl
http/agent
```

**测试数据**:
```
Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36
```

**预期结果**:
```
http/agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36"
```

### 4. URL 解析

**解析规则**:
```wpl
chars:url  // 或直接使用 chars
```

**测试数据**:
```
http://119.122.1.4/
```

**预期结果**:
```
url: "http://119.122.1.4/"
```

### 5. IP 地址解析

**解析规则**:
```wpl
ip
```

**测试数据**:
```
192.168.1.2
```

**预期结果**:
```
ip: 192.168.1.2
```

### 6. Email 文本

`email` 能被 `DataType::from` 认成类型名，但 `ParserFactory::create_simple` 没有这个分支。规则里写 `email` 会在装配阶段得到 `UnSupport`。要抽出邮箱文本，用 `chars`。它不校验邮箱格式。

**解析规则**:
```wpl
chars:email_addr
```

**测试数据**:
```
johnjoke@example.com
```

**预期结果**:
```
email_addr: "johnjoke@example.com"
```

## JSON 数据解析

### 1. 基础 JSON 解析

**解析规则**:
```wpl
rule test {
    (json)
}
```

**测试数据**:
```json
{ "age": 18}
```

**预期结果**:
```
age: 18
```

### 2. 指定字段解析

不写 `take` 时，`json_unescape()` 只处理当前活动字段，默认是最后一个。要两个字符串都还原，按字段 `take`。

**解析规则**:
```wpl
rule test {
    (json(chars@path, chars@txt) | take(path) | json_unescape() | take(txt) | json_unescape())
}
```

**测试数据**:
```json
{"path":"c:\\users\\fc\\file","txt":"line1\nline2"}
```

**预期结果**:
```
path: c:\users\fc\file
txt: 第一行与第二行之间是真实换行
```

### 3. JSON 字段存在性检查

**解析规则**:
```wpl
rule test {
    (json |f_has(age))
}
```

**测试数据**:
```json
{ "age": 18}
```

**预期结果**:
```
age: 18
```

**失败示例**:
```wpl
rule test {
    // 字段不存在
    (json |f_has(age1))
}
```

### 4. JSON 数值范围检查

**解析规则**:
```wpl
rule test {
    (json |f_digit_has(age, 18))
}
```

**测试数据**:
```json
{ "name": "china", "age": 18}
```

**预期结果**:
```
name: "china"
age: 18
```

### 5. JSON 数值列表检查

**解析规则**:
```wpl
rule test {
    (json |f_digit_in(age, [18,19]))
}
```

**测试数据**:
```json
{ "name": "china", "age": 18}
```

**预期结果**:
```
name: "china"
age: 18
```

## 协议解析

### 1. Base64 解码

整行解码是预处理，写在分组前面，并且以 `|` 结尾。内置名字是 `decode/base64`。`|base64|` 不是内置预处理。

**解析规则**:
```wpl
|decode/base64|
(chars:message)
```

**完整示例**（预处理在分组之前）:
```wpl
|decode/base64|
(digit:id<<,>>,time,sn,chars\:),opt(kv\;), (*kv\,)
```

**测试数据**:
Base64 编码的华为防火墙日志

**预期结果**:
解码后的文本格式日志

### 2. KV 键值对解析

**基础 KV 解析**:
```wpl
kv
```

**带字段名的 KV 解析**:
```wpl
kv(@CID)
```

**测试数据**:
```
CID=0x814f041e;vsys=CSG_Security
```

**预期结果**:
```
CID: "0x814f041e"
vsys: "CSG_Security"
```

### 2.1 KvArr 键值对数组解析

`kvarr` 类型专门用于解析 `key=value` 格式的数组，支持逗号或空格分隔，并能自动处理重复键。

**基础 KvArr 解析（逗号分隔）**:
```wpl
rule parse_kvarr {
    (kvarr(ip@sip, digit@cnt))
}
```

**测试数据**:
```
sip="192.168.1.1", cnt=42
```

**预期结果**:
```
sip: 192.168.1.1 (ip类型)
cnt: 42 (digit类型)
```

**空格分隔的 KvArr**:
```wpl
rule parse_whitespace {
    (kvarr(chars@a, chars@b, digit@c))
}
```

**测试数据**:
```
a="foo" b=bar c=1
```

**预期结果**:
```
a: "foo"
b: "bar"
c: 1
```

**重复键的数组索引**:

当同一个键出现多次时，`kvarr` 会自动为重复的键添加数组索引：

```wpl
rule parse_tags {
    (kvarr(chars@tag, digit@count))
}
```

**测试数据**:
```
tag=alpha tag=beta count=3
```

**预期结果**:
```
tag[0]: "alpha"
tag[1]: "beta"
count: 3
```

**类型自动推断**:

`kvarr` 支持自动类型推断，可以识别布尔值、数字和字符串：

```wpl
rule parse_auto_types {
    (kvarr(bool@flag, float@ratio, chars@raw))
}
```

**测试数据**:
```
flag=true ratio=1.25 raw=value
```

**预期结果**:
```
flag: true (bool)
ratio: 1.25 (float)
raw: "value" (chars)
```

**使用元字段忽略特定键**:
```wpl
rule parse_with_ignore {
    (kvarr(_@note, digit@count))
}
```

**测试数据**:
```
note=something count=7
```

**预期结果**:
```
note: (忽略)
count: 7
```

### 2.2 KvArr Raw 快速键值对数组解析

`kvarr_raw` 用于大量 `key=value` 字段的日志。它默认不做自动类型推断，未显式声明的 value 都按 `chars` 输出；只有在子字段中声明的 key 才会深入解析。

**全部按 chars 输出**:
```wpl
rule parse_kvarr_raw {
    (kvarr_raw\,)
}
```

**测试数据**:
```
x="a", b = 123, c = good
```

**预期结果**:
```
x: "a" (chars)
b: "123" (chars)
c: "good" (chars)
```

**指定单个字段类型**:
```wpl
rule parse_kvarr_raw_typed {
    (kvarr_raw(digit@b)\,)
}
```

**测试数据**:
```
x="a", b = 123, c = good
```

**预期结果**:
```
x: "a" (chars)
b: 123 (digit)
c: "good" (chars)
```

### 3. 重复模式解析

**重复固定次数**:
```wpl
12*kv    // 重复12个KV对
2*_      // 忽略 2 个字段
7*kv     // 重复7个KV对
```

**任意重复**:
```wpl
*kv      // 重复任意次数的KV
```

### 4. 可选字段解析

**可选字段**:
```wpl
opt(kv\;)  // 可选的KV对（以分号结尾）
```

### 5. 转义和引用处理

没有 `|str_mode(decoded)|`。整行去引号用预处理 `|unquote/unescape|`，写在分组前面。字段里的 JSON 转义用字段管道 `json_unescape()`，挂在分组内的字段上，通常先 `take` 到那个字段。

```wpl
|unquote/unescape|
(chars:text)
```

```wpl
(json(chars@txt) | take(txt) | json_unescape())
```

## 字段管道（Field Pipes）示例

字段管道（Field Pipes）是 WPL 的强大特性，允许对解析后的字段进行进一步的处理、验证和转换。管道操作符 `|` 用于链接多个处理步骤。

### 1. 编码解码管道

#### Base64 解码

预处理写在分组前面，不要包进 `(...)`。

**解析规则**:
```wpl
rule test {
    |decode/base64|
    (chars:message)
}
```

**测试数据**:
```
SGVsbG8gV29ybGQ=
```

解码后是 `Hello World`。

**预期结果**:
```
message: "Hello World"
```

#### Hex 解码

**解析规则**:
```wpl
rule test {
    |decode/hex|
    (chars:data)
}
```

**测试数据**:
```
48656c6c6f20576f726c64
```

**预期结果**:
```
data: "Hello World"
```

### 2. 字符串处理管道

#### 反转义/去引号处理

`unquote/unescape` 作用在整行：去掉所有 `"`，并把 `\` 后的一个字节留下。它必须写在分组前面。不要先对还需要引号的 JSON 做这一步，引号被去掉后 JSON 就不再是 JSON。

**解析规则**:
```wpl
rule test {
    |unquote/unescape|
    (chars:text)
}
```

**测试数据**:
```
"hello \"world\""
```

**预期结果**:
```
text: hello "world"
```

#### 字段上的 JSON 反转义

`json_unescape()` 是字段管道，挂在分组内的字段上。不写 `take` 时它作用在当前活动字段（默认最后一个）。要对指定字段反转义，先 `take`。JSON 字符串字段默认保留转义，再由 `json_unescape()` 还原。

**解析规则**:
```wpl
rule test {
    (json(chars@path, chars@txt) | take(path) | json_unescape() | take(txt) | json_unescape())
}
```

**测试数据**:
```json
{"path":"c:\\users\\fc\\file","txt":"line1\nline2"}
```

**预期结果**:
```
path: c:\users\fc\file
txt: 第一行与第二行之间是真实换行
```

### 3. 字段验证管道

#### 字段存在性检查

**解析规则**:
```wpl
rule test {
    (json |f_has(name))
}
```

**测试数据**:
```json
{"name": "Alice", "age": 25}
```

**预期结果**:
```
name: "Alice"
age: 25
```

**失败示例**:
```wpl
rule test {
    // email 字段不存在
    (json |f_has(email))
}
```

#### 字符串值检查

**解析规则**:
```wpl
rule test {
    (json |f_chars_has(status, success))
}
```

**测试数据**:
```json
{"status": "success", "message": "Operation completed"}
```

**预期结果**:
```
status: "success"
message: "Operation completed"
```

#### 字符串不在列表检查

**解析规则**:
```wpl
rule test {
    (json |f_chars_not_has(level, error))
}
```

**测试数据**:
```json
{"level": "info", "msg": "Normal operation"}
```

**预期结果**:
```
level: "info"
msg: "Normal operation"
```

#### 字符串值范围检查

**解析规则**:
```wpl
rule test {
    (json |f_chars_in(priority, [high, medium]))
}
```

**测试数据**:
```json
{"priority": "high", "task": "Backup"}
```

**预期结果**:
```
priority: "high"
task: "Backup"
```

### 4. 数值验证管道

#### 数值等于检查

**解析规则**:
```wpl
rule test {
    (json |f_digit_has(age, 25))
}
```

**测试数据**:
```json
{"name": "Bob", "age": 25}
```

**预期结果**:
```
name: "Bob"
age: 25
```

#### 数值范围检查

**解析规则**:
```wpl
rule test {
    (json |f_digit_in(score, [80,85,90,95,100]))
}
```

**测试数据**:
```json
{"student": "Tom", "score": 90}
```

**预期结果**:
```
student: "Tom"
score: 90
```

### 5. IP 地址验证管道

**解析规则**:
```wpl
rule test {
    (json |f_ip_in(client_ip, [192.168.1.100, 10.0.0.1]))
}
```

**测试数据**:
```json
{"client_ip": "192.168.1.100", "action": "login"}
```

**预期结果**:
```
client_ip: "192.168.1.100"
action: "login"
```

### 6. 多步骤管道处理

**解析规则**:
```wpl
rule test {
    |decode/base64|
    (json | f_digit_has(age, 25))
}
```

**数据流程**:
1. 预处理 `|decode/base64|` 先解码整行
2. 分组里的 `json` 解析对象
3. `f_digit_has(age, 25)` 挂在 `json` 字段上，检查 age 等于 25

`json_unescape()` 不要接在这条后面：`f_digit_has` 会把活动字段留在 `age` 上，而 `age` 是数字，`json_unescape()` 只接受字符串，会失败。

**测试数据** (Base64编码):
```
eyJuYW1lIjogIkFsaWNlIiwgImFnZSI6IDI1fQ==
```

**解码后的数据**:
```json
{"name": "Alice", "age": 25}
```

**预期结果**:
```
name: "Alice"
age: 25
```

### 7. 管道与分组结合

**解析规则**:
```wpl
rule test {
    |decode/base64|
    (digit:id, chars:name | f_has(id) | f_chars_has(name, admin))
}
```

**功能说明**:
- `|decode/base64|` 在分组前面，先解码整行
- `f_has` 和 `f_chars_has` 挂在 `chars:name` 上，此时 `id` 已经在字段集合里
- `f_chars_has(name, admin)` 要求 name 整段等于 `admin`

### 8. 实际应用示例

#### 华为防火墙日志处理

**解析规则**:
```wpl
rule huawei_firewall {
    |decode/base64|
    (
      digit:id\,,
      chars:timestamp\,,
      sn:serial\,,
      chars:type\:,
      kvarr\,
    )
}
```

**处理流程**:
1. Base64 解码日志数据
2. 按逗号读出 ID、时间文本、序列号，再读到冒号前的类型
3. 剩下的 `key=value` 用 `kvarr` 按逗号切开。时间串没有时区，用 `chars`；`<<,>>` 是尖括号定界，这行日志里没有尖括号

#### 带验证的 JSON 解析

**解析规则**:
```wpl
rule api_response {
    (json
        |f_has(status_code)
        |f_digit_in(status_code, [200,201,202])
        |f_chars_in(result_type, [success, partial])
    )
}
```

**功能说明**:
- 解析 JSON 响应
- 验证 status_code 字段存在
- 验证 status_code 在成功范围内
- 验证 result_type 为成功类型

## 复杂组合示例

### 1. Nginx 访问日志解析

**完整解析规则**:
```wpl
rule nginx_log {
    (ip, 2*_, time/clf<[,]>, http/request", http/status, digit:length, chars", http/agent", _")
}
```

**测试数据**:
```
192.168.1.2 - - [06/Aug/2019:12:12:19 +0800] "GET /nginx-logo.png HTTP/1.1" 200 368 "http://119.122.1.4/" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36" "-"
```

**预期结果**:
```
ip: 192.168.1.2
time/clf: 2019-08-06T12:12:19
http/request: GET /nginx-logo.png HTTP/1.1
http/status: 200
length: 368
chars: http://119.122.1.4/
http/agent: Mozilla/5.0(Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36
```

字段没有 `:name` 时，输出名就是类型名，所以时间字段是 `time/clf`。`http/agent` 解析这条样本时会去掉 `5.0` 和 `(Macintosh` 之间的空格。

### 2. 华为防火墙日志解析

**解析规则**:
```wpl
|decode/base64|(digit:id\,,chars:timestamp\,,sn:serial\,,chars:type\:,kvarr\,)
```

**数据流程**:
1. Base64 解码
2. 解析数字 ID
3. 解析时间
4. 解析序列号
5. 解析字符
6. 解析可选的 KV 对
7. 解析多个 KV 对

### 3. 取出 JSON 里的地址和设备名

解析器没有 `+geo`、`+zone`、`+device`。地理位置和设备类型识别不在 WPL 里。下面只把这几个字段抽成字符串。

**解析规则**:
```wpl
rule addr_fields {
    (json(
        chars@src-ip:src_ip,
        chars@dst-ip:dst_ip,
        chars@dev-name:dev_name
    ))
}
```

**功能说明**:
- 取出 `src-ip`、`dst-ip`、`dev-name`
- 字段值保持原文，不做地理或设备查询

### 4. 带管道处理的复杂解析

**多步骤处理**:
```wpl
rule complex_parse {
    |decode/base64|
    (json | f_digit_has(age, 18))
}
```

## WPL 语法要点

### 1. 基本语法结构
```wpl
package package_name {
    rule rule_name {
        (解析表达式)
    }
}
```

### 2. 管道操作符

预处理写在分组前面，以 `|` 收尾。内置预处理只有 `decode/base64`、`decode/hex`、`unquote/unescape`、`strip/bom`、`json_like`，外加 `plg_pipe/<name>`。

字段管道挂在分组里面的字段上，没有结尾的 `|`。不要写成 `|f_has(field)|`。

```wpl
|decode/base64|
(json | f_has(status) | f_digit_has(code, 200))
```

```wpl
(json(chars@message) | take(message) | json_unescape())
```

```wpl
(chars:payload | base64_decode())
```

### 3. 字段命名
```wpl
类型:字段名    // digit:length
类型@JSON路径  // json(chars@path)
```

### 4. 分组、定界与分隔符
```wpl
(...)         // 分组
<[,]>         // 方括号定界，不是逗号分隔
"             // 引号定界
_             // 忽略类型
2*_           // 连续忽略 2 个字段
\s            // 空格分隔符
```

### 5. 可选和重复
```wpl
opt(表达式)   // 可选匹配
N*表达式      // 重复N次
*表达式      // 任意次数重复
```

### 6. 特殊字符转义
```wpl
\;            // 转义分号
\:            // 转义冒号
\,            // 转义逗号
\\            // 转义反斜杠
```

## 总结

WPL 提供了强大的数据解析能力，支持：

1. **多种数据格式**：JSON、KV、时间、网络协议等
2. **灵活的语法**：支持命名、管道、分组、重复等
3. **组合解析**：可以将多种解析器组合使用
4. **编码处理**：支持 Base64、十六进制、转义字符等编码解码

学习建议：
- 从基础类型开始，理解数字、字符串、分隔符的解析
- 掌握时间格式和网络协议的解析方法
- 学习 JSON 解析和字段操作
- 理解管道操作和组合解析的高级用法
- 通过实际日志解析案例练习复杂场景

通过以上示例，可以快速掌握 WPL 的数据解析方法和技巧。
