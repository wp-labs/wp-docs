# starts_with 函数使用指南

## 简介

`starts_with` 是一个 WPL pipe 函数，用于检查字符串字段是否以指定的前缀开始。

## 语法

```wpl
(chars:name | starts_with('prefix'))
```

## 参数

- `prefix`: 字符串类型，要检查的前缀

## 行为

- 管道必须写在分组里面的字段上：`(chars:name | starts_with('prefix'))`。不能写成规则开头的 `|starts_with(...)|`
- 字段是字符串且以前缀开头：成功，字段保持原值
- 字段不是字符串或前缀不匹配时，该字段会被标记为忽略（`ignore`）；`starts_with` 仍返回成功，因此这一步本身不会令规则失败
- 前缀匹配区分大小写
- 空前缀 `''` 匹配任何字符串
- 若要让不匹配变成规则失败，后面再接一个对非字符串会失败的管道，例如 `regex_match` / `chars_has`。`starts_with` 自己不会让 `alt` 走到下一支，因为第一支已经成功
- 含 `//` 的字面量（如 `https://`）可以写在同一行中间：`CommentParser` 只在跳过空白后的**行首**识别 `//` / `/*`。同行引号里的 `starts_with('https://')` 一般没问题；若把含 `//` 的字面量断到下一行且该行以 `//` 开头，剩余部分会被当注释删掉。细节见 [语言参考 · 注释](../07-language-reference.md#注释)

## 使用示例

### 示例 1: 过滤 HTTPS 方案名

```wpl
rule https_filter {
    (chars:scheme | starts_with('https://'))
}
```

**输入:** `https://`
**输出:** 成功，`scheme` 仍是 `https://`

**输入:** `http://`
**输出:** `scheme` 变成 ignore，规则仍然成功

### 示例 2: 过滤 API 路径

```wpl
rule api_filter {
    (chars:path | starts_with('/api/'))
}
```

**输入:** `/api/users`
**输出:** 成功，`path` 仍是 `/api/users`

**输入:** `/home/users`
**输出:** `path` 变成 ignore，规则仍然成功

### 示例 3: 检查日志级别

```wpl
rule error_log {
    (chars:log_level | starts_with('ERROR')),
    (chars:message)
}
```

`starts_with` 只检查已经取出的 `log_level`。前缀不匹配时，这个字段变成 ignore，后面的 `message` 仍会解析，整条规则成功。

### 示例 4: 不匹配时让规则失败

后面再接一个对非字符串会失败的管道。`starts_with` 把字段改成 ignore 之后，下一步失败，规则随之失败。`chars_has` 只接受裸标识符，含 `://` 的值改用 `regex_match`：

```wpl
rule require_https {
    (chars:scheme | starts_with('https://') | regex_match('^https://'))
}
```

**输入:** `https://` → 成功，字段保持 `https://`
**输入:** `http://` → `starts_with('https://')` 把字段改成 ignore，随后 `regex_match` 失败，规则失败

### 示例 5: 不能用它做 alt 分支

`alt` 的第一支只要解析成功就会停。`starts_with` 在不匹配时也返回成功，所以下面这种写法不会改走第二支：

```wpl
alt(
    chars:scheme | starts_with('https://'),
    chars:scheme | starts_with('wss://')
)
```

第一支总会成功。需要“必须是某个前缀”时，用示例 4 那种后接会失败的管道。

## 与 regex_match 的对比

| 特性 | starts_with | regex_match |
|------|------------|-------------|
| 性能 | 更快（字符串前缀检查） | 较慢（正则表达式编译和匹配） |
| 功能 | 只能检查前缀 | 可以匹配中间和结尾 |
| 使用难度 | 简单直观 | 需要了解正则表达式 |
| 失败行为 | 字段改为 ignore，函数返回成功 | 解析失败 |

**何时使用 starts_with:**
- 只需要检查字符串前缀
- 性能要求高
- 简单场景
- 不匹配时只想丢掉该字段、仍让规则成功

**何时使用 regex_match:**
- 需要复杂的模式匹配
- 需要检查中间或结尾内容
- 需要匹配前缀之外的位置。`regex_match` 只判断是否命中，不会把捕获组写回字段

## 注意事项

1. **大小写敏感**: `starts_with('HTTP')` 不会匹配 `http`
2. **完全匹配前缀**: 前缀必须完全匹配，不支持通配符
3. **非字符串**: 字段不是字符串时会被标记为忽略（`ignore`），函数仍返回成功
4. **后续管道**: ignore 不是字符串。后面的 `regex_match` / `chars_has` 会失败，规则才会失败（`chars_has` 参数须为裸标识符，不能写 `https://`）
5. **含 `//` 的字面量**: 写在同一行中间通常安全；避免把 `https://...` 断行到以 `//` 开头的新行。见 [语言参考 · 注释](../07-language-reference.md#注释)

## 实现细节

- 定义位置: `src/ast/processor/function.rs`
- 实现位置: `src/eval/builtins/pipe_fun.rs`
- 解析器: `src/parser/wpl_fun.rs`
- 测试: `src/eval/builtins/pipe_fun.rs`（tests 模块）

## 相关函数

- `regex_match(pattern)`: 正则表达式匹配
- `chars_has(value)`: 检查字段值是否等于指定字符串
- `chars_in([values...])`: 检查字段值是否在列表中
- `chars_replace(target, replacement)`: 替换字符串中的子串
