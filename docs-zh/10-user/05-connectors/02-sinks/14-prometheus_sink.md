# Prometheus Sink 

> Prometheus Sink 已在 `wp-connectors v0.27.0` 实现，并由 `warp-parse 0.42.0` 注册。

Prometheus Sink 会在配置的地址启动 HTTP Exporter，对外暴露 `/metrics`。它从 wparse 内部统计 Record 更新 Counter；进程 CPU 与内存 Gauge 在收到统计 Record 时随 `sink_record` 刷新（不是定时采样）。不接收任意业务指标，也不接受 raw 输入。

## 连接器定义

连接器仅提供 `endpoint` 参数：

```toml
[[connectors]]
id = "prometheus_sink"
type = "prometheus"
allow_override = ["endpoint"]
[connectors.params]
endpoint = "0.0.0.0:9898"   # 监听地址（对外暴露 /metrics）
```

内置指标包括：
- `wparse_receive_data`（从数据源接收条数，带源标签）
- `wparse_parse_all`（解析总量）
- `wparse_send_to_sink`（发送到 sink 的条数，带 sink 标签）
- `wparse_cpu_usage`、`wparse_memory_usage`（资源使用情况）

Counter 由内部 `stage` 统计记录驱动。Gauge 只有进程 CPU 使用率（`sysinfo` 百分比）和进程内存 RSS（MiB），不支持用户自定义 Gauge。

## 可用参数（路由 `params`）

- `endpoint`：Exporter 监听的 `host:port`。工厂默认是 `0.0.0.0:9898`。

## 配置示例

启动 Exporter 并暴露指标：
```toml
version = "2.0"
[sink_group]
name = "/sink/prom_exporter"
oml  = ["metrics"]

[[sink_group.sinks]]
name = "prom"
connect = "prometheus_sink"
params = { endpoint = "0.0.0.0:9898" }
```

验证：`curl http://127.0.0.1:9898/metrics`（进程监听 `0.0.0.0:9898`）。
