# not() - 结果反转包装函数

## 概述

`not()` 是一个包装函数，用于反转（取反）内部管道函数的成功/失败结果。当内部函数匹配成功时，`not()` 返回失败；当内部函数匹配失败时，`not()` 返回成功。

**语法**：
```wpl
(chars:field | not(chars_has(value)))
(json | not(f_chars_has(status, ERROR)))
```

`not(...)` 是字段管道函数，应接在字段解析表达式之后，例如 `chars:field | not(...)`。

**参数**：
- `inner_function`: 字段管道函数（如 `f_chars_has`、`chars_has`、`digit_range`）。不能包选择器 `take` / `last`。

**返回**：
- 内部函数成功 → `not()` 失败
- 内部函数失败 → `not()` 成功

**重要特性**：
- ✅ **保留字段值**：`not()` 只反转结果，不修改字段内容
- ✅ **支持嵌套**：可以使用 `not(not(...))` 实现双重否定
- ✅ **字段选择**：`f_` 函数自己按名字选字段；无前缀函数作用在当前活跃字段上

## 基本用法

### 1. 字符串不等于检查

```wpl
// 当前字段不含 "NDS"（失败则整条管道失败）
(chars:dev_type | not(chars_has(NDS)))

// 语义相近、更直观的写法
(chars:dev_type | chars_not_has(NDS))
```

### 2. 字段不存在检查

```wpl
// optional_field 不存在时 not(f_has) 成功
(json | not(f_has(optional_field)))
```

### 3. 使用目标字段函数

```wpl
// 按名字检查 JSON 子字段，再取反
(json | not(f_chars_has(status, ERROR)))
(json | not(f_chars_in(level, [DEBUG, TRACE])))
```

## 高级用法

### 双重否定

双重否定等同于肯定断言：

```wpl
// not(not(...)) 等同于直接写内层断言
(json | not(not(f_chars_has(status, OK))))
(json | f_chars_has(status, OK))
```

### 组合复杂条件

```wpl
// 先确保有活跃字段，再要求值不是 NDS
(chars:dev_type | has() | not(chars_has(NDS)))
```

### 与数值函数结合

```wpl
// 状态码不在 2xx
(digit:status | not(digit_range(200, 299)))

// 端口不在常用集合里
(json(digit@port) | not(f_digit_in(port, [80,443,8080])))
```

### 与正则表达式结合

```wpl
// 消息不匹配错误类模式（大小写不敏感）
(chars:message | not(regex_match('(?i)error|fail|exception')))
```

## 与现有函数对比

### not(chars_has) vs chars_not_has

虽然功能相似，但语义略有不同：

| 函数 | 字段不存在 | 非Chars类型 | 值不等于 | 值等于 |
|------|-----------|------------|---------|--------|
| `not(chars_has(X))` | ✅ 成功 | ✅ 成功 | ✅ 成功 | ❌ 失败 |
| `chars_not_has(X)` | ✅ 成功 | ✅ 成功 | ✅ 成功 | ❌ 失败 |

**推荐使用**：
- 简单场景：使用 `chars_not_has` （更直观）
- 复杂场景：使用 `not()` 包装其他函数（更灵活）

```wpl
// 复杂否定：包装 digit_range
(digit:status | not(digit_range(400, 499)))

// 简单否定：优先 chars_not_has
(chars:level | chars_not_has(ERROR))
```

## 实际应用场景

### 场景 1：过滤非错误日志

```wpl
rule filter_non_errors {
    // 级别不是 ERROR / WARN 才通过
    (chars:level | not(chars_in([ERROR, WARN])))
}
```

**输入**（每行只有级别）：
```
INFO
ERROR
DEBUG
```

**输出**：
```
INFO     ✅ 通过
ERROR    ❌ 被过滤
DEBUG    ✅ 通过
```

### 场景 2：排除特定设备类型

```wpl
rule exclude_device_types {
    // 排除 NDS / IDS
    (kv | not(f_chars_in(dev_type, [NDS, IDS])))
}
```

**输入**：
```
dev_type=FIREWALL
dev_type=NDS
dev_type=ROUTER
dev_type=IDS
```

**输出**：`FIREWALL` 与 `ROUTER` 通过，`NDS` 与 `IDS` 被过滤。

### 场景 3：非标准端口检查

```wpl
rule non_standard_ports {
    // 不是 80/443，但仍在常见端口上界内
    (digit:port | not(digit_in([80,443])) | digit_range(1, 65535))
}
```

**输入**是单个端口数字：`80` 被过滤，`8080` 通过，`443` 被过滤，`9000` 通过。

### 场景 4：排除测试环境日志

```wpl
rule exclude_test_env {
    // 排除 test / dev / staging
    (chars:env | not(chars_in([test, dev, staging])))
}
```

## 性能考虑

### 性能特征

`not()` 会克隆字段再运行内层函数，开销主要来自内层函数本身。

### 性能优化建议

```wpl
// ✅ 推荐：有专用否定函数时直接用
(chars:level | chars_not_has(ERROR))

// ⚠️ 可接受：没有专用函数时再用 not()
(digit:status | not(digit_range(200, 299)))

// ❌ 不推荐：无意义的双重否定
(chars:level | not(not(chars_has(ERROR))))
```

多层 `not(not(...))` 没有额外语义，可读性更差。

## 常见陷阱

### 陷阱 1：混淆管道级 not() 和组级 not()

```wpl
// 组级 not()：下一个符号不是 ERROR 时通过，不消费输入
not(peek_symbol(ERROR):test)

// 管道级 not()：当前字段不含 ERROR 时通过
(chars:status | not(chars_has(ERROR)))
```

组级 `not()` 包含字段定义，用于负向断言；管道级 `not()` 包含字段管道函数，用于反转该函数的成功或失败结果。两种写法都有效，适用位置和参数不同。

### 陷阱 2：期望 not() 修改字段值

```wpl
// ❌ 误解：以为 not() 会修改字段
(chars:status | not(chars_has(ERROR)))
// 字段值仍然是原始值，not() 只反转匹配结果

// ✅ 正确：如需修改值，使用转换函数
(chars:status | chars_replace(ERROR, OK))
```

### 陷阱 3：not() 包装非字段函数

```wpl
// ❌ 错误：not 不能包裹选择器
(json | not(take(field_name)))

// ✅ 正确：包裹字段管道函数
(json | not(f_has(field_name)))
```

## 与组级 not() 的区别

WPL 中有两种 `not()`：

| 特性 | 管道级 `not()` | 组级 `not()` |
|------|---------------|-------------|
| 用途 | 反转管道函数结果 | 反转字段组匹配 |
| 语法位置 | 管道中 `\| not(...)` | 字段组定义 `not(...)` |
| 参数类型 | 管道函数 | 字段定义 |
| 返回结果 | 成功/失败 | ignore 字段 |

**示例对比**：

```wpl
// 管道级 not()：反转函数结果
(chars:status | not(chars_has(ERROR)))

// 组级 not()：字段存在时失败
not(symbol(ERROR):error_marker)
```

## 最佳实践

### 1. 优先使用专用函数

```wpl
# ✅ 推荐：使用 chars_not_has
(chars:level | chars_not_has(ERROR))

# ⚠️ 次选：使用 not() 包装
(chars:level | not(chars_has(ERROR)))
```

### 2. not() 用于无专用函数的场景

```wpl
# ✅ 推荐：没有 digit_not_in，使用 not()
(json(digit@port) | not(f_digit_in(port, [80,443])))
# ✅ 推荐：没有 digit_not_range，使用 not()
(digit:status | not(digit_range(200, 299)))
```

### 3. 组合多个条件

```wpl
# ✅ 推荐：清晰的逻辑组合
(json | f_has(status) | not(chars_in([ERROR, FATAL])))
```

### 4. 避免过度嵌套

```wpl
# ❌ 不推荐：双重否定令人困惑
(chars:status | not(not(chars_has(OK))))
# ✅ 推荐：直接使用肯定形式
(chars:status | chars_has(OK))
```

## 故障排查

### 问题：not() 没有反转结果

**可能原因**：混淆了管道级和组级 `not()`

```wpl
// 检查是否在正确位置使用
(chars:status | not(chars_has(ERROR)))  // ✅ 正确
not(chars:status)                        // ❌ 错误（这是组级）
```

### 问题：报错 "can only wrap field pipe functions"

**解决方案**：确保包装的是字段管道函数

```wpl
(json | not(take(field)))
(json | not(f_has(field)))
```

## 版本历史

- **1.15.1** (2026-02-07)
  - 新增 `not()` 管道级包装函数
  - 支持反转任何字段管道函数结果
  - 支持嵌套和自动字段选择

## 相关文档

- [字段存在性检查函数](./function_index.md#字段存在性检查-field-existence)
- [字符串匹配函数](./function_index.md#字符串匹配函数-string-matching)
- [组级 not() 文档](./groups.md)
- [函数索引](./function_index.md)

---

**提示**: `not()` 是一个强大的工具，但不要过度使用。大多数情况下，使用专用的否定函数（如 `chars_not_has`）更直观、性能更好。
