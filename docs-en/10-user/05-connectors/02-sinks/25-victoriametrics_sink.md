# VictoriaMetrics Sink

The current `victoriametrics` sink exports wparse’s built-in Prometheus metric snapshot. It does not map arbitrary OML metric records into custom Counter/Gauge series. The sink recognizes system stats stages from the `stage` field, collects runtime stats, and periodically writes Prometheus text to VictoriaMetrics.

## Connector Definition

Connector id is `victoriametrics_sink`. Built-in defaults:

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

Add the sink to a route:

```toml
version = "2.0"

[sink_group]
name = "/sink/victoriametrics"
oml = ["*"]

[[sink_group.sinks]]
name = "vm_metrics"
connect = "victoriametrics_sink"
```

## Parameters

| Parameter | Default | Description |
| --- | --- | --- |
| `endpoint` | `http://127.0.0.1:8428` | VictoriaMetrics base URL. |
| `api_path` | `/api/v1/import/prometheus` | Write API path. |
| `flush_secs` | `1` | Push interval; positive values apply, invalid values keep the default. |
| `timeout_secs` | `5` | HTTP timeout; positive values apply, invalid values keep the default. |

These four can be overridden on the sink instance. Custom mapping knobs such as `mapping`, `metrics`, `keep_labels`, and `time_field` are not part of the current `v0.27.0` connector interface; setting them does not enable custom metric conversion.
Validation only checks that `endpoint` and `api_path` are non-empty; `flush_secs` and `timeout_secs` are parsed as positive numbers at build time or fall back to defaults.

## What Is Exported

The sink processes system stats Records that include `stage` and updates built-in metrics:

- `wparse_receive_data`: source receive stats
- `wparse_parse_all`: parse totals
- `wparse_send_to_sink`: sink output stats
- `wparse_cpu_usage`, `wparse_memory_usage`: current process resource usage
- `oml_privacy_handled_total`, `oml_privacy_fragments_total`: OML privacy stats
- wfusion-related stages also emit event, rule, route, window, and alert stats

CPU and memory metrics are sampled on the `flush_secs` interval. Other stats update from system stage Records. Pushes use Prometheus text encoding and pass a millisecond timestamp via the VictoriaMetrics import API `timestamp` query parameter. A clean sink stop attempts one final push.

## Troubleshooting

- Check `endpoint`, `api_path`, and network reachability.
- Push errors are logged; confirm VictoriaMetrics accepts Prometheus text import.
- This sink does not accept raw input and does not build user-defined metrics from business OML Records.

Source: `wp-connectors v0.27.0` (`src/victoriametrics/factory.rs`, `src/victoriametrics/exporter.rs`, `src/victoriametrics/wparse_metrics.rs`).
