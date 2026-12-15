# digit_range 函数使用指南

## 概述

`digit_range` 是 WPL 中的数值范围检查函数，用于判断**当前整数字段**是否落在指定的单个闭区间内。它是字段管道，不是规则级预处理，也没有 `f_digit_range(...)`。

## 快速开始

### 基本语法

```wpl
digit_range(begin, end)
```

挂在已经解析出的整数字段后面，例如：

```wpl
(digit:status | digit_range(200, 299))
```

- **begin**: 范围下界（无符号整数，由 `digit1` 读取）
- **end**: 范围上界（无符号整数，由 `digit1` 读取）
- 检查方式：当前字段为 `Value::Int`，且 `begin <= value <= end`（闭区间）
- 失败：不是整数、没有活动字段、或不在区间内

### 简单示例

```wpl
// 检查数值是否在 [0, 100] 范围内
(digit:n | digit_range(0, 100))

// 检查 HTTP 成功状态码（200-299）
(digit:status | digit_range(200, 299))

// 检查端口号是否在常见上界内（0-65535，不校验合法性）
(digit:port | digit_range(0, 65535))
```

## 参数格式

### 1. 单个范围

一次调用只检查一个连续闭区间：

```wpl
// 端口常见上界
(digit:port | digit_range(0, 65535))

// HTTP 2xx
(digit:status | digit_range(200, 299))

// 年龄段示意
(digit:age | digit_range(18, 150))
```

### 2. 范围限制说明

**注意**：`digit_range` 仅支持单个范围。多个不连续区间请拆成多条 rule，或用 `digit_in([...])` 表达离散值（见下文「与分支逻辑配合」「与 digit_in 的对比」）。

```wpl
// ✅ 单个范围检查
(digit:status | digit_range(200, 299))  // 2xx 状态码

// ✅ 离散集合用 digit_in
(digit:status | digit_in([200, 201, 301, 302]))

// ❌ 不再支持多范围数组语法
// digit_range([200, 300], [299, 399])
```

### 3. 边界值处理

范围检查是**闭区间**，包含边界值：

```wpl
// [100, 200] - 包含 100 和 200
(digit:n | digit_range(100, 200))

// 检查值 100: ✅ 通过（等于下界）
// 检查值 200: ✅ 通过（等于上界）
// 检查值 150: ✅ 通过（在范围内）
// 检查值 99:  ❌ 失败（小于下界）
// 检查值 201: ❌ 失败（大于上界）
```

### 4. 关于负数边界

`begin` / `end` 由无符号 `digit1` 解析，**不能在参数里写负号**。

```wpl
// ❌ 负号边界会解析失败
// digit_range(-20, 40)
// digit_range(-400, 8848)

// ✅ 需要非负区间时，把下界写成 0 或其它无符号值
(digit:temp_c | digit_range(0, 80))
```

若业务必须表达「低于 0」这类条件，请在抽取阶段用别的方式得到非负度量，或在 OML / 应用层处理；不要依赖 `digit_range(-n, m)`。

## 实际应用场景

### 场景 1：HTTP 状态码分类

```wpl
rule http_success_check {
    // 样本本身是状态码整数
    (digit:status_code | digit_range(200, 299))
}
```

示例数据：

```
200  → ✅ 通过（在 [200,299] 范围内）
204  → ✅ 通过
301  → ❌ 失败
404  → ❌ 失败
```

如需同时覆盖 2xx 与 3xx，拆成两条 rule（或在拓扑里用不同规则名），不要写已废弃的多区间数组：

```wpl
rule http_success {
    (digit:status_code | digit_range(200, 299))
}

rule http_redirect {
    (digit:status_code | digit_range(300, 399))
}
```

### 场景 2：性能指标监控

```wpl
rule response_time_check {
    // 响应时间（毫秒），正常范围 0–500
    (digit:response_time | digit_range(0, 500))
}
```

示例数据：`50` ✅，`200` ✅，`1000` ❌。

### 场景 3：端口号验证

```wpl
rule system_port_check {
    // 常见系统端口段示意（1–1023）
    (digit:port | digit_range(1, 1023))
}
```

示例数据：`80` ✅，`443` ✅，`8080` ❌。

### 场景 4：时间段过滤

```wpl
rule morning_hours_check {
    // 小时字段在上午 9–12
    (digit:hour | digit_range(9, 12))
}
```

示例数据：`10` ✅，`11` ✅，`15` ❌。

多个时间段同样拆 rule：

```wpl
rule morning {
    (digit:hour | digit_range(9, 12))
}

rule afternoon {
    (digit:hour | digit_range(14, 18))
}
```

### 场景 5：年龄分段

```wpl
rule adult_age_check {
    // 从 JSON 取出 age 后再检查；take 不能写在规则开头当预处理
    (json | take(age) | digit_range(18, 65))
}
```

示例数据（JSON 字段 `age`）：`30` ✅，`50` ✅，`15` ❌，`70` ❌。

### 场景 6：优先级过滤

```wpl
rule high_priority_filter {
    // 只处理高优先级 1–3
    (digit:priority | digit_range(1, 3))
}
```

示例数据：`1` ✅，`3` ✅，`5` ❌。

### 场景 7：数据质量检查

```wpl
rule data_quality_check {
    // 传感器读数示意：非负区间 [0, 80]
    // （负温不能写成 digit_range(-40, 80)，见上文「关于负数边界」）
    (digit:temperature | digit_range(0, 80))
}
```

示例数据：`25` ✅，`0` ✅，`100` ❌。

## 使用限制

### 类型限制

`digit_range` 只能处理**整数类型**的字段：

```wpl
# ✅ 正确 - 字段是整数
status_code: 200 -> digit_range(200, 299)

# ❌ 错误 - 字段是字符串
level: "200" -> digit_range(200, 299)  # 会失败

# ❌ 错误 - 字段是 IP 地址
ip: 192.168.1.1 -> digit_range(192, 200)  # 会失败
```

可加载写法示例：

```wpl
(digit:status_code | digit_range(200, 299))
(chars:level | digit_range(200, 299))      // 类型不对，会失败
(ip:client | digit_range(192, 200))        // 类型不对，会失败
```

### 参数要求

1. **参数必须是无符号标量**：
   ```wpl
   // ✅ 正确
   digit_range(1, 10)

   // ❌ 不支持数组参数（旧语法）
   // digit_range([1], [10])

   // ❌ 不支持负号
   // digit_range(-1, 10)
   ```

2. **范围下界应小于等于上界**：
   ```wpl
   // ✅ 正确
   digit_range(1, 10)      // 1 <= x <= 10
   digit_range(10, 10)     // x == 10（单点）

   // ⚠️ 语法能过，但逻辑上永远不匹配
   digit_range(10, 1)      // 10 <= x <= 1
   ```

### 不支持的特性

1. **不支持浮点字段**：
   ```wpl
   // 字段必须是 Value::Int；float 会失败
   // (float:ratio | digit_range(1, 10))
   ```

2. **不支持无限范围**：
   ```wpl
   // ❌ 没有 infinity 关键字
   // digit_range(0, infinity)
   ```

3. **不支持多范围数组**：
   ```wpl
   // ❌ 不支持数组多区间
   // digit_range([1, 100], [10, 200])
   // 请拆成多条 rule，或改用 digit_in
   ```

4. **没有字段版 `f_digit_range`**：要先把目标变成当前活跃整数字段（如 `digit:...` 或 `json | take(age)`），再接 `digit_range`。

## 完整示例

### 示例 1：日志严重性过滤

```wpl
rule log_error_filter {
    // 严重性用整数编码：1=CRITICAL，2=ERROR，…
    (digit:severity | digit_range(1, 2))
}
```

日志级别定义：

```
1 = CRITICAL
2 = ERROR
3 = WARNING
4 = WARN
5 = INFO
6 = DEBUG
```

### 示例 2：性能监控组合

一条规则里通常只描述一种解析形状。响应时间与状态码若在同一行，按字段顺序写进同一分组；若来自 JSON，分别 `take` 后检查（每次 `take` 切换活跃字段）：

```wpl
rule performance_monitor {
    (
      digit:response_ms
      | digit_range(0, 1000)   // 0–1000ms 认为正常
    )
}

rule status_ok {
    (digit:status | digit_range(200, 299))
}
```

从 JSON 连续检查两个字段时：

```wpl
rule json_perf_and_status {
    (
      json
      | take(response_ms)
      | digit_range(0, 1000)
      | take(status)
      | digit_range(200, 299)
    )
}
```

### 示例 3：时间窗口分析

```wpl
rule weekday_check {
    // 1=周一 … 7=周日；工作日 1–5
    (digit:day_of_week | digit_range(1, 5))
}
```

## 性能说明

实现对当前整数执行闭区间比较，时间和空间复杂度均为常数级。

## 错误处理

### 常见错误

1. **没有活动字段 / 选错字段**
   ```
   错误: 管道失败（如 not in range / 无活动字段）
   原因: 还没有整数字段，或 take 目标不存在
   解决: 先解析出 digit 字段，或 (json | take(name) | digit_range(...))
   ```

2. **字段类型不匹配**
   ```
   错误: 管道失败
   原因: 当前字段不是 Value::Int
   解决: 确保上游是 digit / 整数 JSON 字段
   ```

3. **数值不在范围内**
   ```
   错误: 管道失败
   原因: 整数存在，但不满足 begin <= value <= end
   解决: 检查区间是否写对；多区间请拆 rule
   ```

## 与其他函数配合使用

### 与字段选择器配合

```wpl
// 先从 JSON 取出字段，再检查范围
(json | take(status_code) | digit_range(200, 299))
```

### 与条件检查配合

```wpl
// 先确认有活跃字段，再做区间检查
(digit:n | has() | digit_range(0, 100))
```

### 与转换函数配合

`digit_range` 是断言，不改字段值。需要改写字符串时，在字符串字段上用 `chars_replace` 等；整数区间检查与字符串转换不要混在同一活跃字段上硬接。

```wpl
// 整数断言
(digit:status | digit_range(200, 299))

// 字符串转换（另一条规则 / 另一个字段）
(chars:message | chars_replace(error, ERROR))
```

### 与分支逻辑配合

多段不连续区间用**多条 rule**（由拓扑或调用方选择），避免已废弃的数组参数：

```wpl
rule status_2xx {
    (digit:status | digit_range(200, 299))
}

rule status_3xx {
    (digit:status | digit_range(300, 399))
}
```

否定某个区间用 `not`：

```wpl
(digit:status | not(digit_range(200, 299)))
```

## 最佳实践

### 1. 范围设计原则

```wpl
// ✅ 推荐：语义清晰的单区间
(digit:status | digit_range(200, 299))  // HTTP 2xx

// ❌ 避免：旧数组语法
// digit_range([200], [299])
```

### 2. 简洁明了的单范围

```wpl
// ✅ 推荐：简单直接
(digit:n | digit_range(0, 100))

// ✅ 多个区间：多条 rule 或 digit_in（离散时）
(digit:status | digit_in([200, 301, 404]))
```

### 3. 范围的可读性

```wpl
(digit:status | digit_range(200, 299))  // HTTP 成功状态码
(digit:age | digit_range(18, 65))       // 工作年龄段示意
```

### 4. 边界值测试

```wpl
(digit:n | digit_range(100, 200))
// 测试：100 ✅, 200 ✅, 99 ❌, 201 ❌
```

### 5. 使用多规则处理不连续范围

```wpl
// ✅ 推荐：两条 rule，语义清楚
rule range_low {
    (digit:n | digit_range(1, 10))
}
rule range_high {
    (digit:n | digit_range(50, 100))
}

// ❌ 避免：已废弃数组语法
// digit_range([1, 50], [10, 100])
```

## 调试技巧

### 1. 测试单个范围

```wpl
// 从简单的单个范围开始
(digit:n | digit_range(0, 100))
```

### 2. 验证字段类型

```wpl
// 确认当前是整数字段：digit_has 要求 Int
(digit:my_field | digit_has(0))
```

### 3. 检查边界值

用 `wpadm rule parse` 准备边界样本（下界 −1 / 下界 / 上界 / 上界 +1），对照是否通过。

## 常见问题 (FAQ)

### Q1: 如何检查单个特定值？

```wpl
(digit:status | digit_range(200, 200))  // 只匹配 200
// 或
(digit:status | digit_in([200]))
```

### Q2: 范围可以倒序吗？

语法上可以写，但逻辑上没有意义：

```wpl
(digit:n | digit_range(100, 50))  // begin > end，永远不匹配
```

### Q3: 如何实现「不在范围内」的逻辑？

```wpl
(digit:status | not(digit_range(200, 299)))
```

### Q4: 支持浮点数吗？

不支持。字段必须是 `Value::Int`；`float` 字段上调用会失败。

### Q5: 如何检查多个不连续的范围？

拆成多条 rule，或离散值改用 `digit_in`：

```wpl
rule in_1_10 {
    (digit:n | digit_range(1, 10))
}
rule in_100_200 {
    (digit:n | digit_range(100, 200))
}
```

### Q6: 性能够用吗？

实现使用整数比较，目前没有对外公布的性能基准数据。

### Q7: 旧的数组语法还能用吗？

不能，已废弃：

```wpl
// ❌ 旧语法
// digit_range([200], [299])

// ✅ 现行语法
(digit:status | digit_range(200, 299))
```

## 与 digit_in 的对比

| 特性 | digit_range | digit_in |
|------|------------|----------|
| 用途 | 单个连续闭区间 | 集合成员检查 |
| 参数 | 两个无符号标量（begin, end） | 一个数组（值列表；逗号后不要空格） |
| 适用场景 | 连续范围 | 离散值 |
| 示例 | `digit_range(0, 100)` | `digit_in([200,404,500])` |

```wpl
// digit_range - 适合连续范围
(digit:status | digit_range(200, 299))

// digit_in - 适合离散值
(digit:status | digit_in([200,404,500]))
```

## 更多资源

- **函数参考**：[08-functions-reference.md](../08-functions-reference.md)
- **函数索引**：[function_index.md](./function_index.md)
- **实现**：以当前 `wp-lang`（wparse 锁定版本，如 0.10）源码为准

## 版本历史

- **1.13.1**（文档记事）
  - 双参数形式：`digit_range(begin, end)`
  - 废弃数组语法：`digit_range([begins], [ends])`
  - 单范围闭区间检查
- **与 wp-lang 0.10 / wparse 0.42 对齐**
  - `begin`/`end` 为无符号 `digit1`，不支持参数负号
  - 无 `f_digit_range`
  - 必须挂在已解析的整数字段管道上

---

**提示**：`digit_range` 适合连续整数区间（状态码段、端口段、时间小时等）。多个不连续区间请拆 rule；离散值请用 `digit_in`。
