# OML Pipe Functions Reference

This page lists every OML pipe function (PipeFun) with syntax, parameters, examples, and notes.

## Table of contents

- [Encoding and escaping](#encoding-and-escaping)
- [Time conversion](#time-conversion)
- [Data extraction and conversion](#data-extraction-and-conversion)
- [Network and paths](#network-and-paths)
- [NLP text processing](#nlp-text-processing)

---

## Encoding and escaping

### base64_encode

Encodes a string as Base64.

**Syntax**
```oml
result = pipe read(field) | base64_encode ;
```

**Input**: `chars` (string)  
**Output**: `chars` (Base64 string)

**Example**
```oml
name : example_base64_encode
---
password : chars = take() ;
encoded_password = pipe read(password) | base64_encode ;

# Input: "hello123"
# Output: "aGVsbG8xMjM="
```

**Implementation**
- Definition: `crates/wp-oml/src/language/syntax/functions/pipe/base64.rs`
- Evaluator: `crates/wp-oml/src/core/evaluator/transform/pipe/base64.rs`

---

### base64_decode

Decodes Base64 into text using a chosen encoding.

**Syntax**
```oml
# Default UTF-8
result = pipe read(field) | base64_decode() ;

# Explicit encoding
result = pipe read(field) | base64_decode(Gbk) ;
```

**Input**: `chars` (Base64)  
**Output**: `chars` (decoded string)

**Parameters**
- `encoding` (optional):
  - `Utf8` (default)
  - `Utf16le` — UTF-16 little-endian
  - `Utf16be` — UTF-16 big-endian
  - `Gbk`
  - `Gb18030`
  - `Big5` — Traditional Chinese
  - `ShiftJIS` — Japanese
  - `EucJp` — Japanese EUC-JP
  - `EucKr` — Korean EUC-KR
  - `Latin1` — ISO-8859-1

**Example**
```oml
name : example_base64_decode
---
encoded : chars = take() ;

decoded_utf8 = pipe read(encoded) | base64_decode() ;
decoded_gbk = pipe read(encoded) | base64_decode(Gbk) ;
decoded_utf16 = pipe read(encoded) | base64_decode(Utf16le) ;

# Input: "aGVsbG8xMjM="
# Output (UTF-8): "hello123"
```

**Notes**
- Invalid Base64 returns the original value
- Encoding failure returns the original value

---

### html_escape

Escapes HTML special characters to entities.

**Syntax**
```oml
result = pipe read(field) | html_escape ;
```

**Input**: `chars`  
**Output**: `chars`

**Rules**
- `&` → `&amp;`
- `<` → `&lt;`
- `>` → `&gt;`
- `"` → `&quot;`
- `'` → `&#x27;`

**Example**
```oml
name : example_html_escape
---
raw_html : chars = take() ;
escaped = pipe read(raw_html) | html_escape ;

# Input: "<div>Hello & World</div>"
# Output: "&lt;div&gt;Hello &amp; World&lt;/div&gt;"
```

---

### html_unescape

Reverses HTML entity escaping.

**Syntax**
```oml
result = pipe read(field) | html_unescape ;
```

**Input**: `chars` (escaped HTML)  
**Output**: `chars`

**Example**
```oml
name : example_html_unescape
---
escaped : chars = take() ;
unescaped = pipe read(escaped) | html_unescape ;

# Input: "&lt;div&gt;Hello &amp; World&lt;/div&gt;"
# Output: "<div>Hello & World</div>"

# Round trip
round_trip = pipe read(raw) | html_escape | html_unescape ;
```

---

### json_escape

Escapes JSON special characters in a string.

**Syntax**
```oml
result = pipe read(field) | json_escape ;
```

**Input**: `chars`  
**Output**: `chars`

**Rules**
- `"` → `\"`
- `\` → `\\`
- `/` → `\/`
- newline → `\n`
- tab → `\t`
- carriage return → `\r`
- form feed → `\f`
- backspace → `\b`

**Example**
```oml
name : example_json_escape
---
text : chars = take() ;
json_escaped = pipe read(text) | json_escape ;

# Input: "Hello\nWorld"
# Output: "Hello\\nWorld"
```

---

### json_unescape

Reverses JSON escape sequences.

**Syntax**
```oml
result = pipe read(field) | json_unescape ;
```

**Input**: `chars`  
**Output**: `chars`

**Example**
```oml
name : example_json_unescape
---
escaped : chars = take() ;
unescaped = pipe read(escaped) | json_unescape ;

# Input: "Hello\\nWorld"
# Output: "Hello\nWorld"
```

---

### str_escape

General string escaping for special characters.

**Syntax**
```oml
result = pipe read(field) | str_escape ;
```

**Input**: `chars`  
**Output**: `chars`

**Example**
```oml
name : example_str_escape
---
raw : chars = take() ;
escaped = pipe read(raw) | str_escape ;
```

---

## Time conversion

### Time::to_ts

Converts a time field to a UNIX timestamp (seconds).

**Syntax**
```oml
result = pipe read(time_field) | Time::to_ts ;
```

**Input**: `time`  
**Output**: `digit` (seconds)

**Example**
```oml
name : example_time_to_ts
---
occur_time : time = take() ;
timestamp = pipe read(occur_time) | Time::to_ts ;

# Input: 2000-10-10 00:00:00
# Output: 971107200
```

**Uses**
- Normalize timestamps
- Database storage
- Compare and compute deltas

---

### Time::to_ts_ms

Milliseconds since epoch.

**Syntax**
```oml
result = pipe read(time_field) | Time::to_ts_ms ;
```

**Input**: `time`  
**Output**: `digit` (milliseconds)

**Example**
```oml
name : example_time_to_ts_ms
---
occur_time : time = take() ;
timestamp_ms = pipe read(occur_time) | Time::to_ts_ms ;

# Input: 2000-10-10 00:00:00
# Output: 971107200000
```

---

### Time::to_ts_us

Microseconds since epoch.

**Syntax**
```oml
result = pipe read(time_field) | Time::to_ts_us ;
```

**Input**: `time`  
**Output**: `digit` (microseconds)

**Example**
```oml
name : example_time_to_ts_us
---
occur_time : time = take() ;
timestamp_us = pipe read(occur_time) | Time::to_ts_us ;

# Input: 2000-10-10 00:00:00
# Output: 971107200000000
```

---

### Time::to_ts_zone

Timestamp with explicit time zone and unit.

**Syntax**
```oml
# UTC+8, seconds
result = pipe read(time_field) | Time::to_ts_zone(8, s) ;

# UTC-5, milliseconds
result = pipe read(time_field) | Time::to_ts_zone(-5, ms) ;

# UTC, microseconds
result = pipe read(time_field) | Time::to_ts_zone(0, us) ;
```

**Input**: `time`  
**Output**: `digit`

**Parameters**
- `zone` — offset hours
  - Positive: east (e.g. UTC+8 → `8`)
  - Negative: west (e.g. UTC-5 → `-5`)
  - Zero: UTC
- `unit`:
  - `s` — seconds
  - `ms` — milliseconds
  - `us` — microseconds

**Example**
```oml
name : example_time_to_ts_zone
---
occur_time : time = take() ;

ts_utc8_s = pipe read(occur_time) | Time::to_ts_zone(8, s) ;
ts_utc9_ms = pipe read(occur_time) | Time::to_ts_zone(9, ms) ;
ts_utc_minus5_us = pipe read(occur_time) | Time::to_ts_zone(-5, us) ;
ts_utc = pipe read(occur_time) | Time::to_ts_zone(0, s) ;
```

**Notes**
- Zone range: -12 to +14
- Offset is applied when computing the timestamp

---

## Data extraction and conversion

### nth

Returns the Nth array element (0-based index).

**Syntax**
```oml
result = pipe read(array_field) | nth(0) ;  # first
result = pipe read(array_field) | nth(2) ;  # third
```

**Input**: `array`  
**Output**: element type

**Parameters**
- `index` — 0-based index

**Example**
```oml
name : example_nth
---
items : array = collect take(keys: [field1, field2, field3, field4]) ;

first = pipe read(items) | nth(0) ;
third = pipe read(items) | nth(2) ;

# Input: ["hello1", "hello2", "hello3", "hello4"]
# nth(0) → "hello1"
# nth(2) → "hello3"
```

**Notes**
- Out-of-range index returns the original value
- Negative indices are not supported

---

### get

Reads a field from an object.

**Syntax**
```oml
result = pipe read(object_field) | get(field_name) ;
```

**Input**: `obj`  
**Output**: field value type

**Parameters**
- `field_name`

**Example**
```oml
name : example_get
---
user : obj = take() ;

username = pipe read(user) | get(name) ;
user_id = pipe read(user) | get(id) ;

# user = { "name": "Alice", "id": 123 }
# get(name) → "Alice"
# get(id) → 123
```

---

### to_str

String representation of any value.

**Syntax**
```oml
result = pipe read(field) | to_str ;
```

**Input**: any  
**Output**: `chars`

**Example**
```oml
name : example_to_str
---
num : digit = take() ;
num_str = pipe read(num) | to_str ;

# Input: 12345
# Output: "12345"

ip : ip = take() ;
ip_str = pipe read(ip) | to_str ;

# Input: 192.168.1.1
# Output: "192.168.1.1"
```

**Uses**
- Coerce types
- Prepare for concatenation
- Debug output

---

### to_json

Serializes a value to a JSON string.

**Syntax**
```oml
result = pipe read(field) | to_json ;
```

**Input**: any (especially `array`, `obj`)  
**Output**: `chars`

**Example**
```oml
name : example_to_json
---
items : array = collect take(keys: [f1, f2, f3]) ;
items_json = pipe read(items) | to_json ;

# Input: ["hello1", "hello2", "hello3"]
# Output: "[\"hello1\",\"hello2\",\"hello3\"]"

user : obj = take() ;
user_json = pipe read(user) | to_json ;

# Input: { "name": "Alice", "age": 30 }
# Output: "{\"name\":\"Alice\",\"age\":30}"
```

**Uses**
- Serialize structures
- API payloads
- Structured logging

---

### skip_empty

Passes through only non-empty values.

**Syntax**
```oml
result = pipe read(field) | skip_empty ;
```

**Input**: any  
**Output**: same type or empty

**Empty means**
- `""`
- `[]`
- `{}`
- `null`

**Example**
```oml
name : example_skip_empty
---
message : chars = take() ;

valid_message = pipe read(message) | skip_empty | process_function ;

# If message is empty, valid_message is not produced
```

**Uses**
- Clean data
- Skip invalid rows
- Conditional pipelines

---

## Network and paths

### url

Parses a URL and extracts a part.

**Syntax**
```oml
result = pipe read(url_field) | url(domain) ;
result = pipe read(url_field) | url(host) ;
result = pipe read(url_field) | url(path) ;
result = pipe read(url_field) | url(params) ;
```

**Input**: `chars` (URL)  
**Output**: `chars`

**Parameters**
- `type`:
  - `domain` — host without port
  - `host` — host with port
  - `uri` — full URI
  - `path` — path
  - `params` — query string

**Example**
```oml
name : example_url
---
http_url : chars = take() ;

domain = pipe read(http_url) | url(domain) ;
host = pipe read(http_url) | url(host) ;
path = pipe read(http_url) | url(path) ;
params = pipe read(http_url) | url(params) ;

# Input: "https://example.com:8080/path/to/page?id=123&name=test"
# url(domain) → "example.com"
# url(host) → "example.com:8080"
# url(path) → "/path/to/page"
# url(params) → "id=123&name=test"
```

**Notes**
- Invalid URL may return original or empty string
- Missing parts return empty string

---

### path

Splits a file path.

**Syntax**
```oml
result = pipe read(path_field) | path(name) ;
result = pipe read(path_field) | path(path) ;
```

**Input**: `chars`  
**Output**: `chars`

**Parameters**
- `type`:
  - `name` — file name
  - `path` — directory

**Example**
```oml
name : example_path
---
file_path : chars = take() ;

filename = pipe read(file_path) | path(name) ;
directory = pipe read(file_path) | path(path) ;

# Input: "/var/log/system.log"
# path(name) → "system.log"
# path(path) → "/var/log"

# Windows:
# Input: "C:\\Users\\Admin\\file.txt"
# path(name) → "file.txt"
# path(path) → "C:\\Users\\Admin"
```

---

### ip4_to_int

Maps an IPv4 address to a 32-bit integer.

**Syntax**
```oml
result = pipe read(ip_field) | ip4_to_int ;
```

**Input**: `ip` (IPv4)  
**Output**: `digit`

**Example**
```oml
name : example_ip4_to_int
---
src_ip : ip = take() ;
ip_int = pipe read(src_ip) | ip4_to_int ;

# Input: 127.0.0.1
# Output: 2130706433

# Input: 192.168.1.1
# Output: 3232235777
```

**Formula**
```
IP = a.b.c.d
integer = (a × 256³) + (b × 256²) + (c × 256) + d
```

**Notes**
- IPv4 only; IPv6 returns original value
- Useful for range checks and geo lookups

---

## NLP text processing

### extract_main_word

Extracts the first main keyword from mixed Chinese–English text.

Full guide: [extract_main_word PipeFun Guide](./extract_main_word.md)

**Syntax**
```oml
result = pipe read(text_field) | extract_main_word ;
```

**Input**: `chars`  
**Output**: `chars`

**Quick example**
```oml
name : example_extract_main_word
---
log_message : chars = take() ;
keyword = pipe read(log_message) | extract_main_word ;

# Input: "error: connection timeout"
# Output: "error" (domain keyword preferred)

# Input: "用户登录失败"
# Output: "用户"
```

**Features**
- Chinese–English segmentation
- POS filtering (nouns, verbs, adjectives first)
- Stopword filtering
- Log-domain keyword priority

---

### extract_subject_object

Extracts subject, action, object, and status from log lines.

Full guide: [extract_subject_object PipeFun Guide](./extract_subject_object.md)

**Syntax**
```oml
result = pipe read(log_field) | extract_subject_object ;
```

**Input**: `chars`  
**Output**: `obj` with `subject`, `action`, `object`, `status`

**Quick example**
```oml
name : example_extract_subject_object
---
log : chars = take() ;
structure = pipe read(log) | extract_subject_object ;

subject = structure.subject ;
action = structure.action ;
object = structure.object ;
status = structure.status ;

# Input: "Server failed to connect database"
#   subject: "Server"
#   action: "connect"
#   object: "database"
#   status: "failed"
```

**Features**
- Subject / action / object / status detection
- Mixed Chinese–English logs
- POS and affix rules
- Optional debug output

---

## Composition examples

### Example 1: Encoding chain

```oml
name : encode_chain
---
raw_data : chars = take() ;

encoded = pipe read(raw_data)
    | base64_encode
    | html_escape ;

decoded = pipe read(encoded)
    | html_unescape
    | base64_decode() ;
```

### Example 2: Time normalization

```oml
name : time_normalize
---
timestamp : time = take() ;

ts_sec = pipe read(timestamp) | Time::to_ts ;
ts_ms = pipe read(timestamp) | Time::to_ts_ms ;
ts_utc8 = pipe read(timestamp) | Time::to_ts_zone(8, s) ;

ts_str = pipe read(ts_sec) | to_str ;
```

### Example 3: Full URL parse

```oml
name : url_full_parse
---
request_url : chars = take() ;

url_domain = pipe read(request_url) | url(domain) ;
url_host = pipe read(request_url) | url(host) ;
url_path = pipe read(request_url) | url(path) ;
url_params = pipe read(request_url) | url(params) ;

is_https = match url_host {
    "*.443" => true,
    _ => false
};
```

### Example 4: NLP log pipeline

```oml
name : log_nlp_pipeline
---
log_message : chars = take() ;

keyword = pipe read(log_message) | extract_main_word ;
structure = pipe read(log_message) | extract_subject_object ;

is_error = match keyword {
    "error" => true,
    "exception" => true,
    "failed" => true,
    _ => false
};

action = structure.action ;
status = structure.status ;
```

---

## Performance overview

| Category | Cost | Notes |
|---------|---------|------|
| Encoding | Medium | Base64, HTML escapes allocate strings |
| Time | High | Numeric; very fast |
| Extraction | High | Direct access |
| URL/path | Medium | Parse and slice |
| NLP | Lower | Segmentation and POS |

**Tips**
- Avoid duplicate NLP passes on the same line
- Chain encodings in one pipe expression
- Cache hot paths if needed

---

## Adding a new pipe function

See [OML PipeFun development guide](../index.md).

**Checklist**
1. Define struct in `language/syntax/functions/pipe/`
2. Implement `ValueProcessor` in `core/evaluator/transform/pipe/`
3. Add parser support in `parser/pipe_prm.rs`
4. Add tests
5. Update docs

---

Last updated: 2026-02-01