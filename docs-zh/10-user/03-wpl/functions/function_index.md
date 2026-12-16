# WPL Field Functions 函数索引

本文档列出了 WP-Motor WPL 语言中所有可用的 field function（字段函数）。

## 字段选择函数 (Field Selectors)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `take` | `take(field_name)` | 选择指定名称的字段作为活动字段 | - |
| `last` | `last()` | 选择最后一个字段作为活动字段 | - |

## 字符串匹配函数 (String Matching)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `chars_has` | `chars_has(value)` | 检查字符串字段是否等于指定值 | - |
| `chars_not_has` | `chars_not_has(value)` | 检查字符串字段是否不等于指定值 | - |
| `chars_in` | `chars_in([value1, value2, ...])` | 检查字符串字段是否在值列表中 | - |
| `f_chars_has` | `f_chars_has(target, value)` | 检查指定字段是否等于指定值 | - |
| `f_chars_not_has` | `f_chars_not_has(target, value)` | 检查指定字段是否不等于指定值 | - |
| `f_chars_in` | `f_chars_in(target, [values])` | 检查指定字段是否在值列表中 | - |
| `starts_with` | `starts_with('prefix')` | 检查字符串是否以指定前缀开始，否则转为 ignore | [📖 详细文档](./starts_with.md) |
| `regex_match` | `regex_match('pattern')` | 使用正则表达式匹配字符串字段 | [📖 详细文档](./regex_match.md) |

## 数值匹配函数 (Numeric Matching)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `digit_has` | `digit_has(value)` | 检查数值字段是否等于指定值 | - |
| `digit_in` | `digit_in([value1,value2,...])` | 检查数值字段是否在值列表中。数组逗号后不要加空格 | - |
| `digit_range` | `digit_range(begin, end)` | 检查数值是否在指定范围内（闭区间） | [📖 详细文档](./digit_range.md) |
| `f_digit_has` | `f_digit_has(target, value)` | 检查指定字段是否等于指定数值 | - |
| `f_digit_in` | `f_digit_in(target, [values])` | 检查指定字段是否在数值列表中 | - |

## IP 地址匹配函数 (IP Matching)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `ip_in` | `ip_in([ip1, ip2, ...])` | 检查 IP 地址是否在列表中 | - |
| `f_ip_in` | `f_ip_in(target, [ips])` | 检查指定字段的 IP 地址是否在列表中 | - |

## 字段存在性检查 (Field Existence)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `has` | `has()` | 检查当前活动字段是否存在 | - |
| `f_has` | `f_has(target)` | 检查指定字段是否存在 | - |

## 包装函数 (Wrapper Functions)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `not` | `not(inner_function)` | 反转（取反）内部管道函数的成功/失败结果 | [📖 详细文档](./not.md) |

## 字符串转换函数 (String Transformation)

| 函数 | 语法 | 说明 | 文档 |
|------|------|------|------|
| `json_unescape` | `json_unescape()` | 解码 JSON 转义字符（`\n`, `\t`, `\"`, `\\` 等） | - |
| `base64_decode` | `base64_decode()` | Base64 解码字符串字段 | - |
| `chars_replace` | `chars_replace(target, replacement)` | 替换字符串中的子串 | [📖 详细文档](./chars_replace.md) |

## 函数分类总览

### 按功能分类

#### 1. 条件检查函数
用于检查字段是否满足特定条件，不修改字段值。

- 字符串检查：`chars_has`, `chars_not_has`, `chars_in`, `starts_with`, `regex_match`
- 数值检查：`digit_has`, `digit_in`, `digit_range`
- IP 检查：`ip_in`
- 存在性检查：`has`

#### 2. 转换函数
修改字段值的函数。

- 解码：`json_unescape`, `base64_decode`
- 替换：`chars_replace`

#### 3. 字段选择函数
用于选择特定字段作为活动字段。

- `take`: 按名称选择
- `last`: 选择最后一个字段

#### 4. 包装函数
包装其他函数以改变其行为。

- `not`: 反转内部函数的成功/失败结果

### 按目标字段支持分类

#### 操作当前活动字段
- `chars_has`, `chars_not_has`, `chars_in`, `starts_with`
- `digit_has`, `digit_in`, `digit_range`
- `ip_in`
- `has`
- `json_unescape`, `base64_decode`, `chars_replace`
- `regex_match`

#### 可指定目标字段 (带 `f_` 前缀)
- `f_chars_has`, `f_chars_not_has`, `f_chars_in`
- `f_digit_has`, `f_digit_in`
- `f_ip_in`
- `f_has`

## 使用示例

### 基本流水线

```wpl
rule example_pipeline {
    // 1. 已有字符串字段  2. 条件检查  3. 再做替换
    (chars:message
      | chars_has(error)
      | chars_replace(error, ERROR))
}
```

### 复杂条件组合

```wpl
rule status_ok {
    // 状态码落在 2xx
    (digit:status | digit_range(200, 299))
}

rule message_ok {
    // 消息含成功类关键词
    (chars:message | regex_match('(?i)(success|ok|complete)'))
}
```

### 分支逻辑

```wpl
rule error_log {
    // 分支：错误级别
    (chars:level | chars_in([ERROR, FATAL]))
}

rule warn_log {
    // 分支：警告级别
    (chars:level | chars_in([WARN, WARNING]))
}
```

## 性能参考

选型优先看语义是否匹配：固定词用 `chars_has` / `chars_in`，前缀用 `starts_with`，连续整数范围用 `digit_range`，复杂模式再用 `regex_match`。

## 最佳实践

### 1. 合理使用函数类型

```wpl
// ✅ 推荐：固定词用 chars_has
(chars:message | chars_has(error))

// ⚠️ 不推荐：固定词硬上正则（更慢、更绕）
(chars:message | regex_match('^error$'))
```

### 2. 优先使用专用函数

```wpl
// ✅ 推荐：连续整数用 digit_range（参数须无符号）
(digit:status | digit_range(200, 299))

// ⚠️ 不推荐：用正则去凑数字区间
(chars:status | regex_match('^2\d\d$'))
```

### 3. 先选择字段再处理

```wpl
// take 挂在已解析字段后，再做转换
(json | take(message) | chars_replace(old, new))
```

### 4. 组合使用条件函数

```wpl
// 先精确命中，再用模式收紧
(chars:message | chars_has(error) | regex_match('error:\\d+'))
```

## 函数对比

### chars_has vs regex_match

| 特性 | chars_has | regex_match |
|------|-----------|-------------|
| 用途 | 精确字符串匹配 | 模式匹配 |
| 性能 | 极快 | 相对较慢 |
| 灵活性 | 低 | 高 |
| 适用场景 | 已知固定值 | 复杂模式 |

```wpl
(chars:level | chars_has(ERROR))                      // 固定值
(chars:message | regex_match('(?i)error:\s*\d+'))     // 复杂模式（正则用单引号）
```

### digit_in vs digit_range

| 特性 | digit_in | digit_range |
|------|----------|-------------|
| 用途 | 离散值检查 | 范围检查 |
| 参数 | 值列表 | `begin, end` 两个无符号整数 |
| 适用场景 | 特定值（如状态码） | 连续范围 |

```wpl
(digit:status | digit_in([200,404,500]))   // 离散集合
(digit:status | digit_range(200, 299))     // 连续区间
```

### 目标字段函数 vs 活动字段函数

| 特性 | 活动字段函数 | 目标字段函数 |
|------|-------------|-------------|
| 前缀 | 无 | `f_` |
| 字段选择 | 需要先 take | 自动选择 |
| 性能 | 稍快 | 稍慢（需查找） |
| 便利性 | 需要额外步骤 | 一步到位 |

```wpl
(digit:status | digit_has(200))        // 当前活跃字段
(json | f_digit_has(status, 200))      // 按名字选字段
```
## 相关文档

- **实现入口**：`wp-lang/src/eval/builtins/registry.rs`（以 `warp-parse` 锁定的 `wp-lang 0.10.0` 源码为准）
- **字段引用**: [Field Reference](./field_reference.md)
- **分隔符**: [Separator Guide](./separator.md)

## 版本历史

- **1.15.1** (2026-02-07)
  - 新增 `not()` 包装函数
  - 修复 `f_chars_not_has` 和 `chars_not_has` 类型检查bug

- **1.13.4** (2026-02-03)
  - 新增 `starts_with` 函数
  - 完善文档体系

- **1.13.1** (2026-02-02)
  - 新增 `digit_range` 函数
  - 新增 `regex_match` 函数
  - 完善文档体系

- **1.11.0** (2026-01-29)
  - 新增 `chars_replace` 函数
  - 完善 Base64 和 JSON 转义支持

---

**提示**: 选择合适的函数类型可以显著提升性能。优先使用简单的专用函数，仅在需要复杂模式匹配时使用正则表达式。
