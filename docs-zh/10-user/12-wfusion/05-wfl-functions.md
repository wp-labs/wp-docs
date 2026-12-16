# WFL 函数参考

对齐当前 warp-fusion 锁定的 wp-reactor **v2.17.1**。未知函数名求值为 null。运行期阈值可经规则级 `let` 调用 `external(...)`，约束见 warp-fusion 仓库 `docs/useage/rules.md`「运行期阈值」；其中 `to_float` 仅是动态阈值表达式允许的转换，不是通用 WFL 函数。  
**位置**：`expr` = yield/score/entity/let/where/guard 等；`instance` = 仅实例收集上下文；`pipe` = match 步骤 `| measure`；`stats` = stats 度量语法。

Match 管道里的 `count`/`sum`/`avg`/`min`/`max`/`distinct` 见 [04-wfl-syntax.md](./04-wfl-syntax.md)，下表「pipe」列只作对照。

## 聚合 / 窗口

| 名 | 签名 | 含义 | 位置 |
|----|------|------|------|
| `count` | `count(alias)` 一个集合别名 | 事件/度量条数 | instance 调用；pipe：`\| count` |
| `sum` / `avg` | `sum\|avg(alias.field)` | 和 / 均值 | instance；pipe 同名 |
| `min` / `max` | `min\|max(alias.field)` | 最值 | instance；pipe 同名 |
| `distinct` | — | 去重后再 count | **仅 pipe**：`field \| distinct \| count` |
| `collect_set` / `collect_list` | `(alias.field)` | 去重集合 / 有序列表 | instance |
| `first` / `last` | `(alias.field)` | 系列首/末值 | **仅 instance**；写在 guard / `on each` / `events &&` 是编译错误 |
| `stddev` | `(alias.field)` | 总体标准差；不足 2 个数 → 0 | instance |
| `percentile` | `(alias.field, p)` | 分位；`p` 须为数字字面量，`0.0..=100.0` 闭区间 | instance |
| `stat.count` | `stat.count(window_event(a)\|match_event(l)\|match_distinct(l))` | 选择器计数 | instance yield/score |
| `stat.value` | `stat.value(trigger(l)\|final(l))` | 步骤度量值 | instance yield/score |
| `window.has` | `w.has(field[, "name"])` | 窗口是否含值 | 仅 bind/guard；裸 `has()` 编译失败 |
| `baseline` | `(num, seconds [, "mean"\|"ewma"\|"median"])` | 相对滚动基线的 z-score，并更新基线；方法默认 `mean` | **仅步骤 guard**（`events { … && baseline(...) }` 会拒绝） |
| `baseline_dev` | `(entity, metric, num)` | 共享基线 z-score；无基线 → null | expr（`on each where` / bind 可用） |
| `bucket` / `tier` | stats 语法 | 时间桶 / 分档 | **仅 stats keys** |

Stats 专用度量（非表达式函数）：`sumsq`、`distinct_count`、`top(N, field)`、stats 形态的 `last(field)`。

## 字符串

| 名 | 签名 | 含义 |
|----|------|------|
| `contains` / `startswith` / `endswith` | `(text, part)` | 子串/前后缀 → bool |
| `startswith_any` / `endswith_any` | `(text, part, …)` 至少 2 个参数（text + ≥1 part） | 任一前后缀命中 |
| `substr` | `(text, start [, length])` | 按 Unicode 字符索引；正 start 从 1，0 从首字符，负数从末尾 |
| `len` | `(text)` | 长度（实现为字节长） |
| `lower` / `upper` | `(text)` | 大小写 |
| `trim` / `ltrim` / `rtrim` | `(text)` | 去空白 |
| `replace` | `(text, regex, repl)` | 正则替换（pattern 须字面量） |
| `replace_plain` | `(text, from, to)` | 字面替换 |
| `indexof` | `(text, needle)` | 0 基字节下标，无则 -1 |
| `concat` | `(…)` ≥1 | 拼接；任一 null 则失败 |
| `join` | `(value, …)` | 无分隔符拼接；缺字段当空串 |
| `join_by` | `(sep, value, …)` | 带分隔符；缺字段当空串 |
| `count_char` | `(text, char)` | 统计 needle 首字符出现次数 |
| `fmt` | `(template, …)` | `{}` 模板 |
| `regex_match` | `(chars, pattern)` | pattern 字面量或字面量 let |
| `is_blank` | `(text)` | 空白字符串或 null/missing → true；非字符串 → null |
| `null_if_blank` | `(text)` | 空白或 null/missing → null；非空白字符串原样返回 |
| `default_if_blank` | `(text, fallback)` | 空白或 null/missing → 字符串 fallback；否则原字符串 |

## 哈希 / ID

| 名 | 签名 | 含义 |
|----|------|------|
| `md5` / `sha1` / `sha256` | `(chars)` | 小写 hex |
| `sha1_n` | `(chars, length)` length∈1..40 | sha1 前 length 位 hex |
| `hex` | `(chars)` | 原始字节 hex（类型 `hex`） |
| `stable_id` | `(prefix, value, …)` ≥2 | `prefix` + sha256 前 16 hex |

## 数值 / 转换

| 名 | 签名 | 含义 |
|----|------|------|
| `to_int` | `(chars\|digit\|float)` | 精确整数；`"6.5"`/非数字/空 → null |
| `abs` `ceil` `floor` `trunc` `sign` `sqrt` `exp` | `(num)` | 一元运算 |
| `round` | `(x [, precision])` | 四舍五入 |
| `pow` | `(x, y)` | 幂 |
| `log` | `(x [, base])` | 自然对数或指定底 |
| `clamp` | `(x, min, max)` | 夹逼 |
| `is_finite` | `(num)` | 是否有限 |

没有 WFL 函数 `chars()` / `digit()` / `float()` / `ip()` / `bool()`（那是 schema 类型名或 sink filter 字面量）。

## 时间

| 名 | 签名 | 含义 |
|----|------|------|
| `now` / `now_ms` | `()` | 二者同 handler；返回值为 **epoch 毫秒浮点**，不是格式化时间戳 |
| `now_s` / `now_us` / `now_ns` | `()` | epoch 秒 / 微秒 / 纳秒（数字） |
| `time_to_s` / `time_to_ms` | `(time\|number)` | 转 epoch；**仅 engine**（不在 cep 表；写在 guard 里求值为 null） |
| `strftime` | `(time [, format])` | 格式化 |
| `strptime` | `(text, format)` | 解析为 time 类型，运行期值按 epoch 毫秒表示 |
| `time_diff` | `(t1, t2)` | 绝对差（秒） |
| `time_bucket` / `bucket_end` | `(time, interval_s)` | 按 Unix epoch 对齐向下取桶起点；`bucket_end` 返回起点 + interval；interval 须为正秒数 |
| `phase_bucket` | `(time, period_s, bucket_s)` | 按 epoch 周期相位取桶序号；参数为秒，须正数且 period ≥ bucket；负 epoch 返回 0 |

## 集合 / 对象

| 名 | 签名 | 含义 |
|----|------|------|
| `split` | `(text, sep)` | → chars 数组 |
| `mvcount` | `(array)` | 长度 |
| `mvjoin` | `(array, sep)` | 拼回字符串 |
| `mvindex` | `(array, i [, end])` | 单索引可负数（从尾计）；区间切片含 end，负边界从尾计 |
| `mvappend` | `(scalar\|array, …)` | 追加 |
| `mvdedup` / `mvsort` / `mvreverse` | `(array)` | 去重 / 排序 / 反转 |
| `merge` | `(object, …)` | 合并对象 |
| `coalesce` | `(…)` | 首个非 null 且非空白字符串的值 |
| `isnull` / `isnotnull` | `(expr)` | null 判断 |

## 其它

| 名 | 签名 | 含义 |
|----|------|------|
| `cidr_match` | `(ip\|chars, "addr/prefix")` | 是否在 CIDR；子网须字面量 |
| `external` | `(service, arg, …)` | 外部点查；至少要有服务名和一个参数；checker 不做 arity 检查 |

不是函数：`score`、`entity`、`yield`、`emit`、`severity`、`resolve`，以及 seq 关键字 `has <alias>`（≠ `window.has`）。

## 速查：字符串 helper 示例

将字段放在 `yield` 的括号内：

```wfl
yield alerts (
    hash8 = sha1_n(@__wfu_id, 8),
    joined = join_by("|", s.tenant_id, "demo", s.target_host),
    parsed_count = to_int(s.count)
)
```
