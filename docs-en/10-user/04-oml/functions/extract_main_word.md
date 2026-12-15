# extract_main_word PipeFun Guide

## Overview

`extract_main_word` is a PipeFun built on jieba-rs Chinese segmentation. It extracts the first main word (head term) from text. It supports mixed Chinese–English text and is tuned for log analysis.

## Features

### 1. Smart segmentation

Uses jieba-rs to segment Chinese and English uniformly—no separate language handling:

```oml
name: extract_word_example
---
main_word = pipe read(message) | extract_main_word ;
```

### 2. POS-based filtering

Filters head terms using part-of-speech (POS) tags, preferring:
- **Nouns**: n (common noun), nr (person name), ns (place name), nt (organization), nz (proper noun), ng (nominal morpheme)
- **Verbs**: v (verb), vn (verbal noun), vd (adverbial verb)
- **Adjectives**: a (adjective), ad (adverbial adjective), an (nominal adjective)
- **Other**: eng (English), m (numeral), x (string/code)

### 3. Stopword filtering

Automatically filters common stopwords:
- **Chinese**: 的、了、在、是、我、有、和、就、不、都、一、上、也、很、到、说、要、去、你、会、着、没有、看、好、自己、这
- **English**: the, a, an, is, are, was, were, be, been, being, of, at, in, to, for, and, or, but

### 4. Log-domain keywords first

Prioritizes log-domain keywords (highest priority):
- **Log levels**: error, warn, info, debug, fatal, trace
- **System**: exception, failure, timeout, connection, database, server, client, request, response, login, logout, auth, authentication, permission, access
- **Network**: http, https, tcp, udp, ip, port, socket
- **Security**: attack, virus, malware, threat, alert, blocked, denied

## Examples

### Example 1: English text

```oml
name: english_example
---
# Input: "hello world test"
main_word = pipe read(message) | extract_main_word ;
# Output: "hello"
```

### Example 2: Chinese text

```oml
name: chinese_example
---
# Input: "中文分词测试"
main_word = pipe read(message) | extract_main_word ;
# Output: "中文" (noun)

# Input: "我们中出了一个叛徒"
main_word = pipe read(message) | extract_main_word ;
# Output: "出" (verb)
```

### Example 3: Log analysis (domain keywords first)

```oml
name: log_analysis
---
# Input: "error: connection timeout"
keyword = pipe read(log_message) | extract_main_word ;
# Output: "error" (domain keyword, highest priority)

# Input: "database connection failed"
keyword = pipe read(log_message) | extract_main_word ;
# Output: "database" (domain keyword)

# Input: "用户登录失败异常"
keyword = pipe read(log_message) | extract_main_word ;
# Output: "用户" (noun)
```

### Example 4: Mixed text

```oml
name: mixed_text
---
# Input: "HTTP请求超时"
keyword = pipe read(message) | extract_main_word ;
# Output: "HTTP" (English + Chinese mix)
```

### Example 5: Chaining

```oml
name: pipe_chain
---
# Extract main word from log, then lowercase
keyword = pipe read(log) | extract_main_word | to_str ;

# Branch on extracted main word
is_error = match keyword {
    "error" => true,
    "exception" => true,
    _ => false
};
```

## How it works

### Pipeline

```
Input text
    ↓
Trim text
    ↓
jieba segmentation + POS tagging
    ↓
Rule selection:
  1. Domain keyword? → return immediately
  2. Core POS + not stopword? → return
  3. Fallback: first non-empty token
    ↓
Output
```

### Rule priority

1. **Highest**: log-domain keywords (LOG_DOMAIN)
2. **Medium**: core POS (CORE_POS) + not stopword (!LOG_STOP)
3. **Fallback**: first non-empty token

## Performance

### Global singleton

The jieba segmenter uses `lazy_static!` as a process-wide singleton, initialized once:

```rust
lazy_static! {
    static ref JIEBA: Jieba = Jieba::new();
}
```

### Dictionary cache

jieba-rs caches dictionaries internally; repeated segmentation does not reload them.

## Edge cases

| Input | Output | Notes |
|------|------|------|
| Empty string `""` | `""` | Returns empty string |
| All spaces `"   "` | `""` | Empty after trim |
| All stopwords `"的是在了不"` | `"的"` | Falls back to first token |
| Single token `"测试"` | `"测试"` | Returned as-is |
| English casing `"Error Message"` | `"error"` | Domain word (case-insensitive) |

## Customization

### Add domain keywords

Extend the `LOG_DOMAIN` set:

```rust
static ref LOG_DOMAIN: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("error");
    set.insert("custom_keyword");  // custom keyword
    // ...
    set
};
```

### Adjust stopwords

Modify the `LOG_STOP` set:

```rust
static ref LOG_STOP: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("的");
    // set.insert("是");  // comment out words you do not want filtered
    // ...
    set
};
```

### Adjust core POS tags

Modify the `CORE_POS` set:

```rust
static ref CORE_POS: HashSet<&'static str> = {
    let mut set = HashSet::new();
    set.insert("n");   // noun
    set.insert("v");   // verb
    // add or remove POS tags
    set
};
```

## Combining with other PipeFun

### With `to_str`

```oml
result = pipe read(text) | extract_main_word | to_str ;
```

### With `skip_empty`

```oml
result = pipe read(text) | extract_main_word | skip_empty ;
```

### With `base64_encode`

```oml
encoded = pipe read(text) | extract_main_word | base64_encode ;
```

## Notes

1. **POS dependency**: Results depend on jieba-rs POS accuracy.
2. **Domain list**: Refresh domain keywords for your log sources.
3. **Performance**: First call initializes the jieba dictionary; later calls are stable.
4. **Encoding**: Input must be valid UTF-8.

## Related links

- [OML PipeFun development guide](../index.md)
- [jieba-rs on GitHub](https://github.com/messense/jieba-rs)
- [jieba-rs docs](https://docs.rs/jieba-rs)

---

Last updated: 2026-01-31