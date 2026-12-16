# `wfl explain`：resolve / severity

对应当前 warp-fusion **0.20.1-alpha**（wp-reactor v2.17.1）。

## 命令

```bash
wfl explain rules/test.wfl
wfl explain rules/test.wfl --schemas "schemas/*.wfs"
wfl explain rules/test.wfl --schemas "schemas/*.wfs" --var TENANT=prod --var WORK_DIR=/srv/wf
```

默认 schemas glob 为 `schemas/*.wfs`。`--schemas` 可重复传入；`--var KEY=VALUE` 也可重复传入，用于配置变量替换。未显式设置的变量会回退读取环境变量；缺少变量可用 `${VAR:default}` 给默认值。`WORK_DIR` 默认取当前工作目录。schema glob 按当前工作目录解析。

> `wfusion` 二进制只有 `daemon` / `batch` / `version`。旧的 `wfusion rule explain` 已在早期版本移除，不要再用。

## 新增渲染

规则声明了 `resolve` / `severity` 时，explain 会多出对应块；**未声明则输出与以前一致**。

**resolve 示例形态：**

```text
    resolve: after 5m (event) emit once
      hysteresis 10%
```

或带显式恢复条件时列出 `recovered when:` 步骤。时钟为 `event` / `wall`；发射为 `emit once` / `emit every`。

**severity 示例形态：**

```text
    severity:
      warning  (level 1) when cpu >= 80.0
      critical (level 2) when cpu >= 90.0
```

整数阈值会打成带 `.0` 的浮点显示。含档位名、全局 level、绑定标签、比较符与阈值。

彩色 TTY 与管道（非彩色）用词一致。
