# VictoriaMetrics Sink

当前 `victoriametrics` Sink 导出的是 wparse 内置的 Prometheus 指标快照，不支持把任意 OML 指标记录映射成自定义 Counter/Gauge。Sink 从 `stage` 字段识别系统统计阶段，收集运行统计，并按周期向 VictoriaMetrics 写入 Prometheus 文本格式数据。

## 连接器定义

连接器 ID 为 `victoriametrics_sink`。内置默认值如下：

```toml
[[connectors]]
id = "victoriametrics_sink"
type = "victoriametrics"
allow_override = ["endpoint", "api_path", "flush_secs", "timeout_secs"]

[connectors.params]
endpoint = "http://127.0.0.1:8428"
api_path = "/api/v1/import/prometheus"
flush_secs = 1
timeout_secs = 5
```

将 Sink 加入路由：

```toml
version = "2.0"

[sink_group]
name = "/sink/victoriametrics"
oml = ["*"]

[[sink_group.sinks]]
name = "vm_metrics"
connect = "victoriametrics_sink"
```

## 参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `endpoint` | `http://127.0.0.1:8428` | VictoriaMetrics 服务地址。 |
| `api_path` | `/api/v1/import/prometheus` | 写入 API 路径。 |
| `flush_secs` | `1` | 推送间隔；正数生效，无效值保留默认值。 |
| `timeout_secs` | `5` | HTTP 请求超时；正数生效，无效值保留默认值。 |

上述四项可在 Sink 实例参数中覆盖。`mapping`、`metrics`、`keep_labels`、`time_field` 等自定义映射参数不属于当前 `v0.27.0` 连接器接口，设置它们不会启用自定义指标转换。
当前配置校验只检查 `endpoint` 和 `api_path` 非空；`flush_secs`、`timeout_secs` 在构建时解析为正数，否则沿用默认值。

## 当前导出内容

Sink 处理包含 `stage` 的系统统计 Record，更新内置指标：

- `wparse_receive_data`：来源接收统计。
- `wparse_parse_all`：解析总量统计。
- `wparse_send_to_sink`：Sink 输出统计。
- `wparse_cpu_usage`、`wparse_memory_usage`：当前进程资源使用情况。
- `oml_privacy_handled_total`、`oml_privacy_fragments_total`：OML 隐私处理统计。
- wfusion 相关阶段还会输出事件、规则、路由、窗口和告警统计。

CPU 和内存指标按 `flush_secs` 间隔采样。其他统计根据系统阶段 Record 更新。推送使用 Prometheus 文本编码，并通过 VictoriaMetrics import API 的 `timestamp` 查询参数传递毫秒时间戳。正常停止 Sink 时会尝试最后一次推送。

## 排查

- 检查 `endpoint`、`api_path` 和网络连通性。
- 推送错误会记录日志；确认 VictoriaMetrics API 接受 Prometheus 文本导入格式。
- 该 Sink 不接收 raw 输入，也不从业务 OML Record 生成用户自定义指标。

依据：`wp-connectors v0.27.0` 的 `src/victoriametrics/factory.rs`、`src/victoriametrics/exporter.rs`、`src/victoriametrics/wparse_metrics.rs`。
