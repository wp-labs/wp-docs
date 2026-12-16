# 值分档 severity 与告警生命周期字段

引入于 warp-fusion **0.14.0–0.16.1-alpha**；当前 warp-fusion **0.20.1-alpha** 锁定 **wp-reactor v2.17.1**。

## `severity` 值分档

同一条告警按指标值分级，**升级不换身份**（共用 `__wfu_episode_id`）。

```wfl
events { m : metrics }
match<host:1m:fixed> {
    on event { cpu: m.cpu | avg >= 80; }
    resolve after 5m hysteresis 10%
    severity warning  when cpu >= 80
    severity critical when cpu >= 90
    emit once
}
```

要点：

- 写法：`severity <name> when <label> <cmp> <number>`
- `when` 后面的名字是 **`on event` 分支标签**（上例 `cpu:`），不是裸字段名
- **必须**配合 `resolve`；仅事件路径（与 `on close` / `and close` 同用是硬错误）
- 档位名词表：`info < warning < critical`（可只声明子集；未知名 / 重名报错）
- 命中取**全局级别最高**的档（与声明顺序无关）；档位**只升不降**
- 升级时即使 `emit once` 也会额外发一条 `escalate`，同一 `__wfu_episode_id`
- `emit once`（默认）：每个 episode 只发一条常规 `firing`；升档仍会追加 `escalate`。需要逐窗心跳写 `emit every`
- `emit every` 的 `__wfu_severity` 与 `__wfu_alert_value` 保留 episode 已达到的最高档及进入该档时的度量读数。同档位后续读数不会刷新这份记录，因此该读数不一定是 episode 内的数值最大值。
- firing / escalate 的 `score(<label>)` 按本次命中计算。resolved 行会将保留的最高档读数注回对应标签，因此 `score(<label>)` 在 resolved 行使用该读数。

### `resolve` 约束（摘要）

- 需要 `:fixed`、单阶段、不能与 `on event<accu>` / `|>` 同用
- `hysteresis <pct>%` 与 `{ steps }` 互斥；pct ∈ **(0, 100)**；`hysteresis` 要求恰好一个 `on event` 步骤，该步可有多个 `&&` / `||` 谓词，但每个谓词不能带分支级 `&& guard`；比较仅 `>` `>=` `<` `<=`
- 显式 `{ steps }` 须镜像 on-event 的 source/字段/guard/变换/度量，只改比较与阈值
- 时钟默认 `event`；`wall` 合法但 checker 警告（不可回放，wfgen 不对拍）
- **关机 / EOS 不会合成 `resolved`**；未恢复的 episode 直接丢掉

## 全局级别 `__wfu_severity_level`

| 档位名 | level |
|--------|-------|
| `info` | 0 |
| `warning` | 1 |
| `critical` | 2 |

跨规则可比；`yield` 可用 `@__wfu_severity_level`。

## 生命周期 / 分档字段（告警契约）

字段名以引擎常量为准（注意带 `_time` 后缀）：

声明 `resolve` 后：

| 字段 | 类型 | 说明 |
|------|------|------|
| `__wfu_status` | chars | `firing` / `resolved` |
| `__wfu_episode_id` | chars | 16 位 hex，firing 与 resolved 共用 |
| `__wfu_episode_start_time` | chars | ISO UTC；firing / resolved 都有 |
| `__wfu_episode_end_time` | chars | **仅** `resolved` |

配置了 `severity` 时额外有：

| 字段 | 说明 |
|------|------|
| `__wfu_severity` | 本次记录携带的档位名；当前匹配未命中档位时，若 episode 先前已达到过档位则沿用所达最高档，否则不写 |
| `__wfu_severity_level` | 全局级别 0/1/2；本次记录携带当前命中档或 episode 保留档位时写 |
| `__wfu_alert_event` | `fire` / `escalate` / `resolve`；本次记录携带档位时写 |
| `__wfu_alert_value` | 判定该档位的度量读数，不是规则 `score(...)` 的结果；episode 保留最高档进入时的读数 |
| `__wfu_prev_severity` | `escalate` 且此前已有档位时写上一档；首次从无档位进入时可能没有该字段 |

`limits.max_instances` 达到上限而拒收新 episode 时，firing 仍可能发出，但不会创建 episode 跟踪项；这类记录没有 `__wfu_status`、episode ID / 起始时间，也不会有对应的 `resolved`。可查看 `alert.episodes_dropped_total` 计数。

其它常在元数据里的字段：`__wfu_origin`（`event` / `close:*`）、`__wfu_close_reason`、`__wfu_fired_at`、`__wfu_emit_time`、`__wfu_summary`。  
`__wfu_origin == "close:*"` **不是**恢复；恢复看 `__wfu_status == "resolved"`。

`yield` 可引用 `@__wfu_severity`、`@__wfu_alert_value` 等。  
**所有 `@` / `@__wfu_*` 只能出现在 `yield` 里**；写在 score / entity / `let` / `where` 是编译错误。

**解析优先级（0.16.1）**：actual 侧优先读 `__wfu_*`；规则 `yield` 同名的 `status` / `severity` **不会**覆盖生命周期字段。

## wfgen 对拍（0.16.0）

- expected（`OracleAlert`）可带 `status` / `severity` / `severity_level` / `prev_severity` / `alert_event` / `alert_value` / `episode_id`
- actual 从对应 `__wfu_*` 解析
- `wfgen verify`：expected 侧**有值**才对拍；旧 expected 缺字段则跳过

生命周期示例顺序：`warning` firing → `critical` escalate → `resolved`。
