# WFL 语法参考

对齐当前 warp-fusion **0.20.1-alpha** / 引擎 **wp-reactor v2.17.1**（`wf-lang`）。  
本文覆盖规则骨架、主要子句与表达式；内置函数见 [05-wfl-functions.md](./05-wfl-functions.md)。  
`severity` / `resolve` / `emit` 语义细节见 [02-severity-lifecycle.md](./02-severity-lifecycle.md)。

sink 侧 `.cond` 的 `filter` / `chars(...)` **不是** WFL，见 [01-sink-filter.md](./01-sink-filter.md)。

## 规则骨架

```wfl
rule <name> {
    [meta { key = "value" ... }]
    [let name = expr ...]
    events { alias : window_name [&& bool_expr] ... }   // 必填、非空；声明间以空白分隔
    [let name = expr ...]
    <body>                                               // 普通规则三者择一；也可调用 pattern
    entity(<type>, <id-expr>)                            // 必填
    yield <window> [@vN] [: preset...] ( field = expr, ... )  // 必填
    [conv { ... }]
    [limits { key = value; ... }]
}
```

`<body>` 只能是一种：

| 形态 | score | `let` |
|------|-------|-------|
| `match<…> { … } -> score(<expr>)` | 末级必填 | 可用 |
| `on each <alias> [where <bool>] -> score(<expr>)` | 末级必填 | 可用 |
| `stats<dur[:fixed\|session]> … { measures }` | 隐式 0，无 `-> score` | **禁止** |
| `pattern_name(args)` | 展开为 `match … -> score(...)` | 由展开后的 match 决定 |

规则阶段可用 `|>` 连接多个 `match` / `on each` 阶段，阶段可跟 `join`；`stats` 不支持 join 或管道。非末级阶段不能写 `score`，末级必须写 `score`。普通阶段可在 join 后写后置 `where <bool>`；管道中只有末级阶段可写这种后置过滤，`on each` 自带的别名 `where` 仍可用于各阶段。Pattern 调用不能追加后置 `where` 或 `|>`。

文件级还可有：开头的 `use "path.wfl"`（导入另一文件的顶层列表；相对路径以当前 `.wfl` 文件所在目录为基准）、`pattern`、顶层命名列表（`NAME = (value, ...)`，供 `expr in NAME` / `expr not in NAME` 引用）、`yield preset`，以及规则之后的 `test <name> for <rule_name> { input { ... } expect { ... } [options { ... }] }`。Schema 文件由 `--schemas` / 运行配置单独加载。Pattern 以 `${param}` 做文本参数替换，主体必须是 `match<…> { … } -> score(...)`；调用会展开为该 match。  
`_global.wfl` 只放 `yield preset`，不当普通规则编译。

### `events`

```wfl
events {
    s : auth_events
    e : conn_events && e.proto == "tcp"
}
```

绑定条件用 `&&`，没有 WFL 关键字 `filter`。

### `let`

规则内只读派生字段，按声明顺序求值，后续用裸名引用。  
可用于 `on each` / match / deferred join / `close`；**不能**用在 `stats`。  
per-event 取字段写 `s.tenant_id`。`first` / `last` / `collect_*` 等实例函数写在 guard / `on each` / `events &&` 里是**编译错误**，不是静默 null。

### `entity` / `yield` / `where`

- `entity(type, id)`：type 为标识符或字符串字面量。
- `yield window [: presets] ( … )`：目标窗口必填；可空 `()`。多个 preset 按引用顺序合并，规则显式字段最后覆盖。参数化 preset（`yield preset name <p, q = 1> (… $p …)`）在 v2.15.1 已可解析与检查。
- join 后的 `where <bool>`：假或 null 丢弃输出。`on each` 还可在别名后写自己的 `where`。
- **`@score` / `@emit_time` / `@__wfu_*` 等 `@` 变量只能出现在 `yield`**；score / entity / `let` / `where` 里写会编译失败。

## `match`

```wfl
match< keys : window > {
    [key { logical = alias.field; ... }]
    on event[<accu>] { steps }          // 或 on event seq / on event any
    [on close { steps } | and close { steps }]
    [resolve after <dur> ...]
    [severity <name> when <label> <cmp> <number> ...]
    [emit once | emit every]
} -> score(<expr>)
```

### 窗口

| 写法 | 模式 |
|------|------|
| `k1, k2 : 5m` | 滑动（默认） |
| `k : 5m : fixed` | 固定 |
| `k : session(30s)` | session gap |
| `k : hop(size, slide)` | hop（size 须为正倍数 slide） |

时长单位：`ms` `s` `m` `h` `d`。数值部分为整数、不支持小数；正时长需带单位，只有 `0` 可省略单位（具体位置是否接受 0 由 checker 校验）。空 key：`match<:5m>`。

### `on event` 三种形态

| 形态 | 说明 |
|------|------|
| `on event { … }` | 有序步骤；可接 `on close` / `and close`，以及 `resolve` / `severity` / `emit` |
| `on event<accu> { … }` | 带累加标记；**与 `resolve` 互斥** |
| `on event seq …` / `on event any …` | 有序链 / 无序共现；此形态下不能接 close/resolve/severity/emit |

`on close` = 事件路径与 close 路径独立；`and close` = 两边都要满足。

### 步骤与管道

```wfl
[label :] source[.field] [&& guard] | [distinct |] measure cmp threshold ;
has <alias> [&& guard] ;     // 等价 count >= 1
```

一步内比较链只能全是 `||` 或全是 `&&`（混用解析错误）。

Match/close 管道（不是表达式函数）：

| 段 | 词 |
|----|-----|
| 变换 | `distinct`（要有字段） |
| 度量 | `count` `sum` `avg` `min` `max` |
| 比较 | `==` `!=` `<` `<=` `>` `>=` |

阈值可为编译期常量，也可在当前版本通过规则级 `let` 使用运行期阈值。动态阈值须遵守 `external(...)`、转换与算术表达式的限制；按 wp-reactor v2.17.1 实现，`external` 服务名须为字符串字面量，参数须为字面量或可折叠的数值常量，算术还支持 `%`（WarpFusion 使用文档当前未列出）。`hysteresis` 可搭配运行期阈值。详情见 warp-fusion 仓库 `docs/useage/rules.md`「运行期阈值」。`count` 带字段时要用 `distinct \| count`。

### `on event seq` / `any`

```wfl
on event seq [consec] [skip = past_last|to_next] {
    has scan;
    has login within 10m;
    not has failed within 5m;
}

on event any {
    scan | count >= 1;
    login | count >= 1;
}
```

- `within`：本步完成 − 上步完成 ≤ dur（首步相对窗口起点）
- `not` 只能配 `has <alias>`（打头的 `not` 会警告：锚定在窗口起点）
- `consec`：严格相邻（默认允许夹带无关事件）
- `skip` 默认 `past_last`；`skip = to_next` 可解析并警告，**运行时仍按 `past_last`**（不做重叠匹配）
- `any` 不支持 `within` / `not` / `consec` / `skip`

`seq` / `any` 不能出现在 `|>` 管道级联阶段里。

### `resolve` / `severity` / `emit`

只支持普通 `on event { ... }`（非 `seq` / `any`）；需要 `:fixed`、单阶段，不能与 `<accu>` 或 `|>` 同用。`resolve` 可与 close 路径共存，`severity` 不可与 close 路径共存。

```wfl
resolve after 5m hysteresis 10%          // 默认时钟 event；可写 wall
resolve after 5m { cpu: m.cpu | avg < 70; }
severity warning  when cpu >= 80
severity critical when cpu >= 90
emit once                                 // 或 emit every；默认 once
```

- `hysteresis` 与 `{ steps }` 互斥；显式恢复步骤须镜像 on-event 的 source/字段/guard/变换/度量，只改比较与阈值
- 无 `resolve` 不能写 `emit`
- `severity` 需要 `resolve`，与 close 同用是**硬错误**；档位名 `info` / `warning` / `critical`
- `emit once`（默认）每 episode 只发一条常规 `firing`；升档仍会额外发 `escalate`。规则同时有 close 与 `resolve` 时会警告：close 路径不适用 `emit` 策略
- `wall` 时钟合法但警告（不可回放）；关机/EOS **不会**合成 `resolved`

### Join 与多阶段规则

```wfl
events { a : auction_events }
match<id:5m> {
    on event { a | count >= 1; }
} -> score(50.0)
join bid_events reduce maxrow(price) tie(dateTime asc)
    within [a.dateTime, a.expires]
    on a.id == bid_events.auction as winner
    emit at a.expires
```

以下是规则内片段。Join 写在阶段的 match / score 之后、下一 `|>` 或规则 `entity` 之前；可有多个。语法形态：

```wfl
join <window> [snapshot | anti | asof [within <dur>]]
    [within <dur> | within [<bound>, <bound>]]
    [reduce maxrow(<field>) [tie(<field>[, asc|desc])]
           | minrow(<field>) [tie(<field>[, asc|desc])]
           | last(<field>) | top(<N>, <field>) [as <label>]]
    on <left-field> == <window>.<right-field> [&& ...]
    [as <label>] [emit at <expr>]
```

- 未写 mode 时为 `inner`；`snapshot`、`anti`、`asof` 为显式模式。`asof within <dur>` 不能再与区间式 `within [...]` 同用。
- `within <dur>` 表示左事件前的区间；`within [lo, hi]` 的边界可用时长或左侧绝对时间表达式，前缀 `<` 为开边界、`<=` 或省略为闭边界。
- `within` 与 `reduce` 可任意先后出现，各至多一次。
- `reduce` 可选；`as <label>` 只能与 reduce 同用，可放在 reduce 后或 `on` 条件后。`top(N, field)` 的 N 必须大于 0；`maxrow` / `minrow` 可带 `tie(field[, asc|desc])`。
- `on` 右侧必须写成目标窗口限定字段；连接键须为标量基础类型（`digit`、`chars`、`bool`、`time`、`ip`、`hex`），不支持 `float` 或嵌套路径。
- `emit at <expr>` 表示 deferred join，必须同时给出 `within` 区间，且其上界须为左侧绝对时间表达式；触发表达式还须满足 checker 约束。
- 静态/provider 窗口只支持缺省 `inner`、`snapshot`、`anti`；不支持 `asof`、时间区间、`reduce` 或 `emit at`。

管道使用 `|>` 连接阶段：每个中间阶段不写 `-> score(...)`，最终阶段必须写；中间阶段的输出别名为 `_in`，可供后续阶段引用。`stats` 规则不支持 join 或 `|>`；Pattern 调用不能接 `where` 或 `|>`。

### `conv` 输出转换

`conv` 写在 `yield` 之后、`limits` 之前，块不能为空；每条链以分号结束：

```wfl
conv {
    sort(-score, event_time) | top(10);
    dedup(entity_id) | where(score >= 50);
}
```

支持 `sort(expr, -expr, ...)`、`top(N)`、`top_ties(N)`、`dedup(expr)`、`where(expr)`，同一链的步骤以 `|` 顺序执行。`top_ties(N)` 前面必须有 `sort`。当前 checker 要求窗口模式为 `fixed` 或 `hop`，且 match key 不能是派生字段或嵌套路径。

### `limits` 资源上限

```wfl
limits {
    max_memory = "512MB"
    max_instances = 10000
    max_throttle = "1000/min"
    on_exceed = throttle
    disk_provider = redb
    max_disk = "20GB"
}
```

块至少有一项，分号可省略。当前支持 `max_memory`（正数 + `KB`/`MB`/`GB`）、`max_instances`（正整数）、`max_throttle`（`count/unit`，单位为 `s`/`sec`/`m`/`min`/`h`/`hr`/`hour`/`d`/`day`）、`on_exceed = throttle | drop_oldest | fail_rule`；`disk_provider = redb` 与 `max_disk` 仅适用于有分组键的 `stats` 规则，且 `max_disk` 需同时配置 `disk_provider` 才生效。旧键 `spill` / `max_spill_bytes` 在值合法时仍接受但会警告，分别迁移为 `disk_provider` / `max_disk`。省略 `limits` 当前产生 checker 警告。容量校准见 warp-fusion 仓库 `docs/useage/memory-limits.md`。

## `stats`（摘要）

```wfl
stats<30m> group by (e.host) {
    e | count as cnt;
    e | avg(cpu) as cpu_avg where e.cpu > 0
}
```

窗口默认 `fixed`，可 `:session`。度量词：`count`、`sum`/`sumsq`/`avg`/`min`/`max`/`distinct_count`/`last(field)`、`top(N, field)`。  
`group by` 表达式可用 `bucket(field, "day"|"hour"|"minute"|"second")`。数值分档不是函数调用，而是在 `group by` 后写 `tier <field> [<b1, <b2, ...]`，例如 `tier e.cpu [<80, <90]`。

## 表达式

优先级（低→高）：`||` → `&&` → `not`/`!` → 比较/`in` → `+ -` → `* / %` → 一元 `-` → 初级。

| 形态 | 写法 |
|------|------|
| 比较 | `== != < <= > >=`（不链式） |
| `in` | `expr in (v, …)` / `expr in NAME`（顶层列表引用）/ 对应 `not in` |
| `if` | `if cond then a else b`（两支都要） |
| `case` | `case subj { "a" \| "b" => x, _ => y }`（`\|` 是多模式，不是 `\|\|`） |
| 调用 | `name(args)` / `stat.count(...)` / `window.has(...)` |
| 字段 | `alias.field`、`alias["x"]`、嵌套下标 |
| 系统 `@` | `@score`、`@emit_time`、`@__wfu_*` 等 |
| 字面量 | 数字、`"字符串"`、`true`/`false` |
| 结构 | `object { k = expr; }`（`: type` 标注可选）、`array [ … ]` |

`case` 的 `_` 必须最后；subject 缺失/null 走 `_`，否则无默认 → null。  
不要用 `match { … }` 做值分派——`match` 留给窗口匹配。

### 常用 `@__wfu_*`（**仅 yield**）

| 名 | 何时有 |
|----|--------|
| `@__wfu_id` / `@__wfu_rule_name` / `@__wfu_score` / `@__wfu_entity_type` / `@__wfu_entity_id` | 总是 |
| `@__wfu_status` / `@__wfu_episode_id` / `@__wfu_episode_start_time` | 有 `resolve`，且 episode 未被 `max_instances` 拒收 |
| `@__wfu_episode_end_time` | 有 episode 身份的 `resolved` 记录 |
| `@__wfu_severity` / `@__wfu_severity_level` / `@__wfu_alert_event` / `@__wfu_alert_value` | 配置了 `severity`，且本次命中档位或 episode 先前已达到过档位（后续记录沿用最高档） |
| `@__wfu_prev_severity` | `escalate` 且此前已有档位 |

完整字段表见 [02-severity-lifecycle.md](./02-severity-lifecycle.md)。另有 `@score`、`@emit_time`、`@event_first_time` 等系统变量，同样只许在 `yield`。

## Schema 类型（不是函数）

`.wfs` 字段类型：`ip` `digit` `float` `chars` `bool` `time` `hex` `object` `array` `array/T`。  
**流式窗口**可以声明 `object` / `array` / `array/T`；禁止的是 **`window<provider>`** 上的 object/array（尚未支持）。输出窗口可用结构化类型。  
WFL 里没有 `chars()` / `digit()` 这类类型构造函数（那是 sink filter / schema 提示里的写法）。
