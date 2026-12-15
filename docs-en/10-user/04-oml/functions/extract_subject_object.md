# extract_subject_object PipeFun Guide

## Overview

`extract_subject_object` is an NLP PipeFun built on jieba-rs segmentation and POS tagging. It extracts subject–action–object–status structure from log text. It supports mixed Chinese–English input and is optimized for log analysis, identifying who did what to whom and the outcome.

## Features

### 1. Subject–object structure

Splits log text into four fields:

- **Subject**: entity performing the action (who/what)
- **Action**: what was done
- **Object**: target of the action (whom/what)
- **Status**: outcome or terminal state

### 2. Word-role classification

Assigns roles using POS and affix rules:

#### English rules
- **Action**
  - Lexicon: connect, login, process, send, receive, etc.
  - `-ing` suffix: connecting, running, processing
  - `-ed` suffix: failed, connected, started
  - `-tion` / `-sion` suffix: authentication, connection (unless in entity allowlist)

- **Status**
  - failed, success, timeout, exception, crashed, etc.
  - Words expressing final outcome

- **Entity**
  - Entity nouns: connection (as entity), session, transaction
  - Domain terms: database, server, client, request, response
  - Default bucket

#### Chinese rules
- **Action**: v, vn, vd
- **Entity**: n, nr, ns, nt, etc.
- **Status**: 失败、成功、超时、异常、错误, etc.

### 3. Debug mode

Optional debug output includes:
- Tokens
- POS tags
- Matched rules
- Confidence scores

## Examples

### Example 1: Basic usage

```oml
name: basic_extract
---
log_message : chars = take() ;

# Extract structure
structure = pipe read(log_message) | extract_subject_object ;

# Input: "database connection failed"
# Output:
#   structure = {
#     "subject": "database",
#     "action": "",
#     "object": "",
#     "status": "failed"
#   }
```

### Example 2: Individual fields

```oml
name: extract_fields
---
log : chars = take() ;

structure = pipe read(log) | extract_subject_object ;

subject = structure.subject ;
action = structure.action ;
object = structure.object ;
status = structure.status ;

# Input: "Server failed to connect database"
# Output:
#   subject: "Server"
#   action: "connect"
#   object: "database"
#   status: "failed"
```

### Example 3: With conditionals

```oml
name: conditional_analysis
---
log_message : chars = take() ;
structure = pipe read(log_message) | extract_subject_object ;

is_failed = match structure.status {
    "failed" => true,
    "失败" => true,
    "exception" => true,
    "异常" => true,
    _ => false
};

is_connection = match structure.action {
    "connect" => true,
    "连接" => true,
    _ => false
};
```

### Example 4: English logs

```oml
name: english_log
---
# Case 1: subject + status
log1 : chars = chars(database connection failed) ;
result1 = pipe read(log1) | extract_subject_object ;
# subject="database", status="failed"

# Case 2: subject + action + status
log2 : chars = chars(User authentication failed) ;
result2 = pipe read(log2) | extract_subject_object ;
# subject="User", action="authentication", status="failed"

# Case 3: status + action + object
log3 : chars = chars(Failed to connect database) ;
result3 = pipe read(log3) | extract_subject_object ;
# subject="database", action="connect", status="Failed"

# Case 4: full structure
log4 : chars = chars(Server failed to connect database) ;
result4 = pipe read(log4) | extract_subject_object ;
# subject="Server", action="connect", object="database", status="failed"

# Case 5: subject + action + status
log5 : chars = chars(Request processing timeout) ;
result5 = pipe read(log5) | extract_subject_object ;
# subject="Request", action="processing", status="timeout"
```

### Example 5: Chinese logs

```oml
name: chinese_log
---
# Case 1: subject + action + status
log1 : chars = chars(数据库连接失败) ;
result1 = pipe read(log1) | extract_subject_object ;
# subject="数据库", action="连接", status="失败"

# Case 2: subject + action + status
log2 : chars = chars(用户登录失败) ;
result2 = pipe read(log2) | extract_subject_object ;
# subject="用户", action="登录", status="失败"

# Case 3: full structure
log3 : chars = chars(服务器连接数据库超时) ;
result3 = pipe read(log3) | extract_subject_object ;
# subject="服务器", action="连接", object="数据库", status="超时"
```

### Example 6: Mixed-language logs

```oml
name: mixed_language
---
log : chars = chars(HTTP请求超时) ;
structure = pipe read(log) | extract_subject_object ;

# Output:
#   subject: "HTTP"
#   action: "请求"
#   object: ""
#   status: "超时"
```

### Example 7: Complex scenario

```oml
name: complex_scenario
---
log : chars = chars(The server is running) ;
structure = pipe read(log) | extract_subject_object ;

# Output:
#   subject: "server"
#   action: "running"  # -ing treated as action
#   object: ""
#   status: ""
```

## How it works

### Pipeline

```
Input log text
    ↓
jieba segmentation + POS tagging
    ↓
For each token:
    ↓
Skip stopwords (的、了、the、a, etc.)
    ↓
Classify role:
  - English → classify_eng()
  - Chinese → classify_cn()
    ↓
Assignment:
  1. Status → first status word
  2. Action → first action word (sets action_seen)
  3. Entity →
     - first entity → Subject
     - first entity after action_seen → Object
    ↓
Structured output
```

### Classification details

#### `classify_eng` (English)

Priority (high to low):

1. **Domain lexicon**
   - `STATUS_WORDS`: failed, success, timeout → Status
   - `ACTION_VERBS`: connect, login, process → Action

2. **Entity noun allowlist**
   - `ENTITY_NOUNS`: connection, session, transaction → Entity
   - Overrides affix rules (so connection is not always Action)

3. **Affix rules**
   - ends with `-ing` (len > 4) → Action (connecting, running)
   - ends with `-ed` (len > 3) → Action (failed, connected)
   - ends with `-tion`/`-sion` (len > 5) → Action (authentication)

4. **Default**
   - other tokens → Entity

#### `classify_cn` (Chinese)

By POS:

1. **Lexicon**
   - `STATUS_WORDS`: 失败、成功、超时 → Status
   - `ACTION_VERBS`: 连接、登录、处理 → Action

2. **POS**
   - `v`/`vn`/`vd` → Action
   - `n`/`nr`/`ns`/`nt`/`nz`/`ng` → Entity

3. **Domain fallback**
   - other POS but in `LOG_DOMAIN` → Entity

### Assignment rules

```rust
// Pseudocode
for word in tokens:
    if is_stopword(word):
        continue

    role = classify(word)

    match role:
        Status =>
            if status.is_empty():
                status = word

        Action =>
            if action.is_empty():
                action = word
                action_seen = true

        Entity =>
            if subject.is_empty():
                subject = word  // first entity → subject
            elif action_seen and object.is_empty():
                object = word   // first entity after action → object
```

## Debug mode

### Enabling

Debug is controlled by the `debug` field on `ExtractSubjectObject` in Rust:

```rust
// In Rust
pub struct ExtractSubjectObject {
    pub debug: bool,  // set true to enable debug
}
```

### Debug payload

When enabled, the result includes a `debug` field (JSON):

```json
{
  "tokenization": ["Server", "failed", "to", "connect", "database"],
  "pos_tags": [
    ["Server", "eng"],
    ["failed", "eng"],
    ["to", "eng"],
    ["connect", "eng"],
    ["database", "eng"]
  ],
  "rules_matched": {
    "subject": "rule2: core_pos(eng) + non_stopword",
    "action": "rule1: action_verb_match",
    "object": "rule1: domain_entity_match (after_action)",
    "status": "rule1: status_word_match"
  },
  "confidence": {
    "subject": 0.8,
    "action": 1.0,
    "object": 1.0,
    "status": 1.0
  }
}
```

### Field reference

- **tokenization**: all tokens
- **pos_tags**: word + POS per token
- **rules_matched**: rule id per field
  - `rule1`: high (lexicon)
  - `rule2`: medium (affix / POS)
  - `rule3`: low (fallback)
- **confidence**: 0.0–1.0
  - 1.0: direct lexicon hit
  - 0.7–0.8: inferred

## Accuracy tests

The codebase includes a full accuracy harness (`extract_word.rs:1045-1337`):

### Dataset

12 labeled cases covering:
- English: subject+status, subject+action+status, status+action+object, full structure
- Chinese: subject+action+status, full structure
- Mixed Chinese–English

### Targets

```
Subject Accuracy: >= 70%
Action Accuracy:  >= 70%
Object Accuracy:  >= 70%
Status Accuracy:  >= 80%
```

### Running tests

```bash
cd crates/wp-oml
cargo test test_accuracy -- --nocapture
```

Sample output:
```
======= Accuracy Test Report =======
Test Case                          Subject    Action     Object     Status     Full
------------------------------------------------------------------------------------------------
EN: entity + status                ✓          ✓          ✓          ✓          ✓
EN: entity + action + status       ✓          ✓          ✓          ✓          ✓
EN: status + action + object       ✓          ✓          ✓          ✓          ✓
...

===== Accuracy Statistics =====
Subject Accuracy: 12/12 = 100.0%
Action Accuracy:  11/12 = 91.7%
Object Accuracy:  12/12 = 100.0%
Status Accuracy:  12/12 = 100.0%
Full Match Rate:  11/12 = 91.7%
```

## Domain lexicons

### STATUS_WORDS

```rust
// English
"failed", "failure", "success", "succeeded", "timeout", "exception",
"crashed", "disconnected", "stopped", "completed", "pending",
"refused", "dropped", "rejected", "expired", "closed"

// Chinese
"失败", "成功", "超时", "异常", "错误", "崩溃",
"断开", "拒绝", "丢失"
```

### ACTION_VERBS

```rust
// English
"connect", "login", "logout", "respond", "start", "stop", "fail",
"run", "process", "send", "receive", "read", "write", "open",
"close", "bind", "listen", "authenticate", "authorize", "create",
"delete", "update", "upload", "download", "retry", "handle",
"load", "fetch", "parse", "resolve", "block", "deny"

// Chinese
"连接", "登录", "登出", "请求", "响应", "启动", "停止",
"处理", "发送", "接收", "读取", "写入", "认证", "访问",
"创建", "删除", "更新", "下载", "上传", "重试"
```

### ENTITY_NOUNS

```rust
// English (-tion words that are entities)
"connection", "transaction", "session", "application",
"configuration", "permission", "operation", "exception"

// Chinese
"连接", "会话", "事务", "应用", "配置", "权限"
```

### LOG_DOMAIN

```rust
// Log levels
"error", "warn", "info", "debug", "fatal", "trace"

// System
"exception", "failure", "timeout", "connection", "database",
"server", "client", "request", "response", "login", "logout",
"auth", "authentication", "permission", "access"

// Network
"http", "https", "tcp", "udp", "ip", "port", "socket"

// Security
"attack", "virus", "malware", "threat", "alert", "blocked", "denied"
```

### LOG_STOP

```rust
// Chinese stopwords
"的", "了", "在", "是", "我", "有", "和", "就", "不", "人",
"都", "一", "一个", "上", "也", "很", "到", "说", "要", "去",
"你", "会", "着", "没有", "看", "好", "自己", "这"

// English stopwords
"the", "a", "an", "is", "are", "was", "were", "be", "been",
"being", "of", "at", "in", "to", "for", "and", "or", "but"
```

## Edge cases

| Input | Output | Notes |
|------|------|------|
| Empty string `""` | All empty | `{subject:"", action:"", object:"", status:""}` |
| All spaces `"   "` | All empty | Empty after trim |
| All stopwords `"的是在了不"` | All empty | Every token filtered |
| Single token `"error"` | Partial fill | Fields set by role |
| No action `"database failed"` | action empty | subject="database", status="failed" |

## Performance

### Global singleton

jieba uses `lazy_static!`:

```rust
lazy_static! {
    static ref JIEBA: Jieba = Jieba::new();
}
```

**Benefits**:
- One-time init
- Dictionary loaded once, stays in memory
- Reused across calls

### Lexicon lookup

Dictionaries use `HashSet`:

```rust
static ref STATUS_WORDS: HashSet<&'static str> = { ... };
static ref ACTION_VERBS: HashSet<&'static str> = { ... };
```

**Performance**: O(1) lookup

## Customization

### Custom status words

Edit `STATUS_WORDS`:

```rust
static ref STATUS_WORDS: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("failed");
    set.insert("custom_status");  // custom status
    // ...
    set
};
```

### Custom action verbs

Edit `ACTION_VERBS`:

```rust
static ref ACTION_VERBS: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("connect");
    set.insert("custom_action");  // custom action
    // ...
    set
};
```

### Custom entity nouns

Edit `ENTITY_NOUNS` (overrides affix rules):

```rust
static ref ENTITY_NOUNS: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("connection");
    set.insert("custom_entity");  // custom entity
    // ...
    set
};
```

### Stopwords

Edit `LOG_STOP`:

```rust
static ref LOG_STOP: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("的");
    // set.insert("是");  // comment out to stop filtering a word
    // ...
    set
};
```

## Combining with other PipeFun

### With `extract_main_word`

```oml
name: combined_nlp
---
log : chars = take() ;

# Fast keyword
keyword = pipe read(log) | extract_main_word ;

# Full structure
structure = pipe read(log) | extract_subject_object ;

is_error_by_keyword = match keyword {
    "error" => true,
    _ => false
};

is_error_by_status = match structure.status {
    "failed" => true,
    "exception" => true,
    _ => false
};
```

### With `to_json`

```oml
name: json_output
---
log : chars = take() ;
structure = pipe read(log) | extract_subject_object ;

json_output = pipe read(structure) | to_json ;

# Output: {"subject":"Server","action":"connect","object":"database","status":"failed"}
```

### With routing

```oml
name: conditional_routing
---
log : chars = take() ;
structure = pipe read(log) | extract_subject_object ;

severity = match structure.status {
    "failed" => digit(3),
    "timeout" => digit(3),
    "exception" => digit(3),
    "成功" => digit(1),
    "success" => digit(1),
    _ => digit(2)
};
```

## Notes

1. **POS dependency**: Segmentation and POS use jieba-rs; Chinese is strong, English uses affix rules.
2. **Domain fit**: Lexicons target logs; other domains may need edits.
3. **Performance**: First call loads jieba (~50ms); later calls are fast.
4. **Encoding**: Input must be valid UTF-8.
5. **Debug**: Debug adds fields; disable in production.

## Related links

- [extract_main_word guide](./extract_main_word.md) — keyword extraction
- [OML pipe functions reference](./pipe_functions.md) — all PipeFun docs
- [OML PipeFun development guide](../index.md) — implementing new functions
- [jieba-rs on GitHub](https://github.com/messense/jieba-rs)
- [jieba-rs docs](https://docs.rs/jieba-rs)

## Source locations

- **Definition**: `crates/wp-oml/src/language/syntax/functions/pipe/extract_word.rs`
- **Implementation**: `crates/wp-oml/src/core/evaluator/transform/pipe/extract_word.rs`
- **Tests**: `crates/wp-oml/src/core/evaluator/transform/pipe/extract_word.rs:649-1374`

---

Last updated: 2026-02-01