# WPL Parsing Examples

This document collects WPL parsing examples: test data, parsing rules, and expected results for learning and reference.

## Table of Contents

1. [Basic Type Parsing](#basic-type-parsing)
2. [Time Format Parsing](#time-format-parsing)
3. [Network Data Parsing](#network-data-parsing)
4. [JSON Data Parsing](#json-data-parsing)
5. [Protocol Parsing](#protocol-parsing)
6. [Field Pipes Examples](#field-pipes-examples)
7. [Complex Combination Examples](#complex-combination-examples)

## Basic Type Parsing

### 1. Number Parsing

**Parsing rule**:

```wpl
digit
```

**Named number parsing**:

```wpl
digit:length
digit:id
digit:port
```

**Test data**:

```
200
368
190
34616
```

**Expected results**:

```
length: 200
port: 8080
id: 12345
```

### 2. String Parsing

**Parsing rule**:

```wpl
chars
```

**Named string parsing**:

```wpl
chars:dev-name
chars:http_referer
chars:user-agent
```

**Test data**:

```
nginx-server
https://www.example.com
curl/7.68.0
```

**Expected results**:

```
dev-name: "nginx-server"
http_referer: "https://www.example.com"
user-agent: "curl/7.68.0"
```

### 3. Ignore Fields, Delimiters, and Separators

`_` is the ignore type, not an underscore separator. To ignore multiple consecutive fields, write `N*_`.

`<[,]>` is bracket delimiting (start `[`, end `]`), not a comma separator. Quote delimiting is `"` after the field.

The space separator is `\s` (exactly one space). `\S` matches whitespace (space or tab).

```wpl
// Ignore 1 field
_
// Ignore 2 fields
2*_
// Read time inside brackets
time<[,]>
// Read quoted string
chars"
// Field ends at space
chars\s
```

**Example usage**:

```wpl
(ip, 2*_, time, chars)
```

## Time Format Parsing

### 1. CLF (Common Log Format) Time Parsing

**Parsing rule**:

```wpl
time/clf
```

**Test data**:

```
06/Aug/2019:12:12:19 +0800
```

**Expected result**:

```
2019-08-06 12:12:19  # converted to standard time format
```

**Bracketed time**:

```
[06/Aug/2019:12:12:19 +0800]
```

**Test example**:

```wpl
rule test {
    (time/clf)
}
```

### 2. Standard Time Format Parsing

**Parsing rule**:

```wpl
time
```

**Sample test data**:

```
2023-05-15 07:09:12
2023/5/15 15:09:12
```

**Expected results**:

```
time: "2023-05-15 07:09:12"
time: "2023-05-15 15:09:12"
```

## Network Data Parsing

### 1. HTTP Request Parsing

**Parsing rule**:

```wpl
http/request
```

**Test data**:

```
GET /nginx-logo.png HTTP/1.1
```

**Expected result**:

```
http/request: "GET /nginx-logo.png HTTP/1.1"
```

### 2. HTTP Status Code Parsing

**Parsing rule**:

```wpl
http/status
```

**Test data**:

```
200
```

**Expected result**:

```
http/status: 200
```

### 3. HTTP User-Agent Parsing

**Parsing rule**:

```wpl
http/agent
```

**Test data**:

```
Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36
```

**Expected result**:

```
http/agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36"
```

### 4. URL Parsing

**Parsing rule**:

```wpl
chars:url  // or plain chars
```

**Test data**:

```
http://119.122.1.4/
```

**Expected result**:

```
url: "http://119.122.1.4/"
```

### 5. IP Address Parsing

**Parsing rule**:

```wpl
ip
```

**Test data**:

```
192.168.1.2
```

**Expected result**:

```
ip: 192.168.1.2
```

### 6. Email Text

`email` is a valid name for `DataType::from`, but `ParserFactory::create_simple` has no branch for it. Writing `email` in a rule yields `UnSupport` at assembly. Use `chars` to extract email text; it does not validate email format.

**Parsing rule**:

```wpl
chars:email_addr
```

**Test data**:

```
johnjoke@example.com
```

**Expected result**:

```
email_addr: "johnjoke@example.com"
```

## JSON Data Parsing

### 1. Basic JSON Parsing

**Parsing rule**:

```wpl
rule test {
    (json)
}
```

**Test data**:

```json
{ "age": 18}
```

**Expected result**:

```
age: 18
```

### 2. Specified Field Parsing

Without `take`, `json_unescape()` only affects the active field, which defaults to the last one. To unescape two strings, `take` each field in turn.

**Parsing rule**:

```wpl
rule test {
    (json(chars@path, chars@txt) | take(path) | json_unescape() | take(txt) | json_unescape())
}
```

**Test data**:

```json
{"path":"c:\\users\\fc\\file","txt":"line1\nline2"}
```

**Expected result**:

```
path: c:\users\fc\file
txt: real newline between line1 and line2
```

### 3. JSON Field Existence Check

**Parsing rule**:

```wpl
rule test {
    (json |f_has(age))
}
```

**Test data**:

```json
{ "age": 18}
```

**Expected result**:

```
age: 18
```

**Failure example**:

```wpl
rule test {
    // field does not exist
    (json |f_has(age1))
}
```

### 4. JSON Numeric Value Check

**Parsing rule**:

```wpl
rule test {
    (json |f_digit_has(age, 18))
}
```

**Test data**:

```json
{ "name": "china", "age": 18}
```

**Expected result**:

```
name: "china"
age: 18
```

### 5. JSON Numeric List Check

**Parsing rule**:

```wpl
rule test {
    (json |f_digit_in(age, [18,19]))
}
```

**Test data**:

```json
{ "name": "china", "age": 18}
```

**Expected result**:

```
name: "china"
age: 18
```

## Protocol Parsing

### 1. Base64 Decoding

Whole-line decoding is preprocessing, written before the group and ending with `|`. The built-in name is `decode/base64`. `|base64|` is not a built-in preprocessor.

**Parsing rule**:

```wpl
|decode/base64|
(chars:message)
```

**Full example** (preprocessing before the group):

```wpl
|decode/base64|
(digit:id<<,>>,time,sn,chars\:),opt(kv\;), (*kv\,)
```

**Test data**:

Base64-encoded Huawei firewall log

**Expected result**:

Decoded plain-text log format

### 2. KV Key-Value Parsing

**Basic KV parsing**:

```wpl
kv
```

**Named KV parsing**:

```wpl
kv(@CID)
```

**Test data**:

```
CID=0x814f041e;vsys=CSG_Security
```

**Expected result**:

```
CID: "0x814f041e"
vsys: "CSG_Security"
```

### 2.1 KvArr Key-Value Array Parsing

The `kvarr` type parses `key=value` arrays with comma or space separation and handles duplicate keys automatically.

**Basic KvArr parsing (comma-separated)**:

```wpl
rule parse_kvarr {
    (kvarr(ip@sip, digit@cnt))
}
```

**Test data**:

```
sip="192.168.1.1", cnt=42
```

**Expected result**:

```
sip: 192.168.1.1 (ip)
cnt: 42 (digit)
```

**Space-separated KvArr**:

```wpl
rule parse_whitespace {
    (kvarr(chars@a, chars@b, digit@c))
}
```

**Test data**:

```
a="foo" b=bar c=1
```

**Expected result**:

```
a: "foo"
b: "bar"
c: 1
```

**Array indices for duplicate keys**:

When the same key appears multiple times, `kvarr` adds array indices:

```wpl
rule parse_tags {
    (kvarr(chars@tag, digit@count))
}
```

**Test data**:

```
tag=alpha tag=beta count=3
```

**Expected result**:

```
tag[0]: "alpha"
tag[1]: "beta"
count: 3
```

**Automatic type inference**:

`kvarr` infers booleans, numbers, and strings:

```wpl
rule parse_auto_types {
    (kvarr(bool@flag, float@ratio, chars@raw))
}
```

**Test data**:

```
flag=true ratio=1.25 raw=value
```

**Expected result**:

```
flag: true (bool)
ratio: 1.25 (float)
raw: "value" (chars)
```

**Ignore specific keys with meta fields**:

```wpl
rule parse_with_ignore {
    (kvarr(_@note, digit@count))
}
```

**Test data**:

```
note=something count=7
```

**Expected result**:

```
note: (ignored)
count: 7
```

### 2.2 KvArr Raw Fast Key-Value Array Parsing

`kvarr_raw` is for logs with many `key=value` fields. It does not infer types by default; undeclared values are emitted as `chars`; only keys declared in subfields are parsed with their declared types.

**All values as chars**:

```wpl
rule parse_kvarr_raw {
    (kvarr_raw\,)
}
```

**Test data**:

```
x="a", b = 123, c = good
```

**Expected result**:

```
x: "a" (chars)
b: "123" (chars)
c: "good" (chars)
```

**Single typed field**:

```wpl
rule parse_kvarr_raw_typed {
    (kvarr_raw(digit@b)\,)
}
```

**Test data**:

```
x="a", b = 123, c = good
```

**Expected result**:

```
x: "a" (chars)
b: 123 (digit)
c: "good" (chars)
```

### 3. Repeat Pattern Parsing

**Fixed repeat count**:

```wpl
12*kv    // 12 KV pairs
2*_      // ignore 2 fields
7*kv     // 7 KV pairs
```

**Unbounded repeat**:

```wpl
*kv      // any number of KV pairs
```

### 4. Optional Field Parsing

**Optional field**:

```wpl
opt(kv\;)  // optional KV (semicolon-terminated)
```

### 5. Escape and Quote Handling

There is no `|str_mode(decoded)|`. Use preprocessing `|unquote/unescape|` before the group for whole-line unquoting. Use field pipe `json_unescape()` on fields inside the group, usually after `take` on that field.

```wpl
|unquote/unescape|
(chars:text)
```

```wpl
(json(chars@txt) | take(txt) | json_unescape())
```

## Field Pipes Examples

Field pipes are a powerful WPL feature for further processing, validation, and transformation of parsed fields. The pipe operator `|` chains multiple steps.

### 1. Encoding and Decoding Pipes

#### Base64 Decoding

Write preprocessing before the group; do not wrap it inside `(...)`.

**Parsing rule**:

```wpl
rule test {
    |decode/base64|
    (chars:message)
}
```

**Test data**:

```
SGVsbG8gV29ybGQ=
```

Decodes to `Hello World`.

**Expected result**:

```
message: "Hello World"
```

#### Hex Decoding

**Parsing rule**:

```wpl
rule test {
    |decode/hex|
    (chars:data)
}
```

**Test data**:

```
48656c6c6f20576f726c64
```

**Expected result**:

```
data: "Hello World"
```

### 2. String Processing Pipes

#### Unescape / Unquote

`unquote/unescape` applies to the whole line: remove all `"`, and keep the byte after `\`. It must appear before the group. Do not run this before JSON that still needs quotes—without quotes it is no longer valid JSON.

**Parsing rule**:

```wpl
rule test {
    |unquote/unescape|
    (chars:text)
}
```

**Test data**:

```
"hello \"world\""
```

**Expected result**:

```
text: hello "world"
```

#### JSON Unescape on Fields

`json_unescape()` is a field pipe on fields inside the group. Without `take`, it affects the active field (default: last). Use `take` first to target a specific field. JSON string fields keep escapes by default until `json_unescape()` restores them.

**Parsing rule**:

```wpl
rule test {
    (json(chars@path, chars@txt) | take(path) | json_unescape() | take(txt) | json_unescape())
}
```

**Test data**:

```json
{"path":"c:\\users\\fc\\file","txt":"line1\nline2"}
```

**Expected result**:

```
path: c:\users\fc\file
txt: real newline between line1 and line2
```

### 3. Field Validation Pipes

#### Field Existence Check

**Parsing rule**:

```wpl
rule test {
    (json |f_has(name))
}
```

**Test data**:

```json
{"name": "Alice", "age": 25}
```

**Expected result**:

```
name: "Alice"
age: 25
```

**Failure example**:

```wpl
rule test {
    // email field does not exist
    (json |f_has(email))
}
```

#### String Value Check

**Parsing rule**:

```wpl
rule test {
    (json |f_chars_has(status, success))
}
```

**Test data**:

```json
{"status": "success", "message": "Operation completed"}
```

**Expected result**:

```
status: "success"
message: "Operation completed"
```

#### String Not in List Check

**Parsing rule**:

```wpl
rule test {
    (json |f_chars_not_has(level, error))
}
```

**Test data**:

```json
{"level": "info", "msg": "Normal operation"}
```

**Expected result**:

```
level: "info"
msg: "Normal operation"
```

#### String Value in List Check

**Parsing rule**:

```wpl
rule test {
    (json |f_chars_in(priority, [high, medium]))
}
```

**Test data**:

```json
{"priority": "high", "task": "Backup"}
```

**Expected result**:

```
priority: "high"
task: "Backup"
```

### 4. Numeric Validation Pipes

#### Numeric Equality Check

**Parsing rule**:

```wpl
rule test {
    (json |f_digit_has(age, 25))
}
```

**Test data**:

```json
{"name": "Bob", "age": 25}
```

**Expected result**:

```
name: "Bob"
age: 25
```

#### Numeric List Check

**Parsing rule**:

```wpl
rule test {
    (json |f_digit_in(score, [80,85,90,95,100]))
}
```

**Test data**:

```json
{"student": "Tom", "score": 90}
```

**Expected result**:

```
student: "Tom"
score: 90
```

### 5. IP Address Validation Pipe

**Parsing rule**:

```wpl
rule test {
    (json |f_ip_in(client_ip, [192.168.1.100, 10.0.0.1]))
}
```

**Test data**:

```json
{"client_ip": "192.168.1.100", "action": "login"}
```

**Expected result**:

```
client_ip: "192.168.1.100"
action: "login"
```

### 6. Multi-Step Pipe Processing

**Parsing rule**:

```wpl
rule test {
    |decode/base64|
    (json | f_digit_has(age, 25))
}
```

**Data flow**:

1. Preprocessing `|decode/base64|` decodes the whole line first
2. `json` in the group parses the object
3. `f_digit_has(age, 25)` is attached to the `json` field and checks `age` equals 25

Do not chain `json_unescape()` after this: `f_digit_has` leaves the active field on `age`, which is numeric; `json_unescape()` only accepts strings and will fail.

**Test data** (Base64-encoded):

```
eyJuYW1lIjogIkFsaWNlIiwgImFnZSI6IDI1fQ==
```

**Decoded data**:

```json
{"name": "Alice", "age": 25}
```

**Expected result**:

```
name: "Alice"
age: 25
```

### 7. Pipes Combined with Groups

**Parsing rule**:

```wpl
rule test {
    |decode/base64|
    (digit:id, chars:name | f_has(id) | f_chars_has(name, admin))
}
```

**Behavior**:

- `|decode/base64|` before the group decodes the whole line first
- `f_has` and `f_chars_has` attach to `chars:name`; by then `id` is already in the field set
- `f_chars_has(name, admin)` requires `name` to equal `admin` exactly

### 8. Practical Application Examples

#### Huawei Firewall Log Processing

**Parsing rule**:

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

**Processing flow**:

1. Base64-decode the log
2. Read ID, timestamp text, and serial by comma, then type up to the colon
3. Remaining `key=value` pairs are split by comma with `kvarr`. The timestamp has no timezone—use `chars`. `<<,>>` is angle-bracket delimiting; this log line has no angle brackets

#### JSON Parsing with Validation

**Parsing rule**:

```wpl
rule api_response {
    (json
        |f_has(status_code)
        |f_digit_in(status_code, [200,201,202])
        |f_chars_in(result_type, [success, partial])
    )
}
```

**Behavior**:

- Parse JSON response
- Verify `status_code` exists
- Verify `status_code` is in the success set
- Verify `result_type` is a success type

## Complex Combination Examples

### 1. Nginx Access Log Parsing

**Full parsing rule**:

```wpl
rule nginx_log {
    (ip, 2*_, time/clf<[,]>, http/request", http/status, digit:length, chars", http/agent", _")
}
```

**Test data**:

```
192.168.1.2 - - [06/Aug/2019:12:12:19 +0800] "GET /nginx-logo.png HTTP/1.1" 200 368 "http://119.122.1.4/" "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36" "-"
```

**Expected result**:

```
ip: 192.168.1.2
time/clf: 2019-08-06T12:12:19
http/request: GET /nginx-logo.png HTTP/1.1
http/status: 200
length: 368
chars: http://119.122.1.4/
http/agent: Mozilla/5.0(Macintosh; Intel Mac OS X 10_14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/75.0.3770.142 Safari/537.36
```

Without `:name`, the output name is the type name, so the time field is `time/clf`. Parsing this sample with `http/agent` removes the space between `5.0` and `(Macintosh`.

### 2. Huawei Firewall Log Parsing

**Parsing rule**:

```wpl
|decode/base64|(digit:id\,,chars:timestamp\,,sn:serial\,,chars:type\:,kvarr\,)
```

**Data flow**:

1. Base64 decode
2. Parse numeric ID
3. Parse time
4. Parse serial number
5. Parse characters
6. Parse optional KV pairs
7. Parse multiple KV pairs

### 3. Extract Address and Device Name from JSON

There is no `+geo`, `+zone`, or `+device` in the parser. Geo and device classification are outside WPL. The rule below only extracts those fields as strings.

**Parsing rule**:

```wpl
rule addr_fields {
    (json(
        chars@src-ip:src_ip,
        chars@dst-ip:dst_ip,
        chars@dev-name:dev_name
    ))
}
```

**Behavior**:

- Extract `src-ip`, `dst-ip`, `dev-name`
- Values stay as raw text; no geo or device lookup

### 4. Complex Parsing with Pipes

**Multi-step processing**:

```wpl
rule complex_parse {
    |decode/base64|
    (json | f_digit_has(age, 18))
}
```

## WPL Syntax Highlights

### 1. Basic Syntax Structure

```wpl
package package_name {
    rule rule_name {
        (parse expression)
    }
}
```

### 2. Pipe Operator

Preprocessing goes before the group and ends with `|`. Built-in preprocessing: `decode/base64`, `decode/hex`, `unquote/unescape`, `strip/bom`, `json_like`, plus `plg_pipe/<name>`.

Field pipes attach to fields inside the group; no trailing `|`. Do not write `|f_has(field)|`.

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

### 3. Field Naming

```wpl
type:field_name    // digit:length
type@JSON_path     // json(chars@path)
```

### 4. Groups, Delimiters, and Separators

```wpl
(...)         // group
<[,]>         // bracket delimiters, not comma-separated
"             // quote delimiter
_             // ignore type
2*_           // ignore 2 consecutive fields
\s            // space separator
```

### 5. Optional and Repeat

```wpl
opt(expression)   // optional match
N*expression      // repeat N times
*expression       // unbounded repeat
```

### 6. Special Character Escapes

```wpl
\;            // escaped semicolon
\:            // escaped colon
\,            // escaped comma
\\            // escaped backslash
```

## Summary

WPL provides strong parsing capabilities:

1. **Many data formats**: JSON, KV, time, network protocols, and more
2. **Flexible syntax**: naming, pipes, groups, repetition
3. **Combined parsing**: compose multiple parsers
4. **Encoding handling**: Base64, hex, escape sequences

Learning tips:

- Start with basic types: numbers, strings, separators
- Learn time formats and network protocol parsing
- Practice JSON parsing and field operations
- Understand pipes and combined parsing for advanced cases
- Practice complex scenarios with real log parsing examples

These examples should help you pick up WPL parsing patterns quickly.