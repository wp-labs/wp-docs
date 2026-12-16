# Wp-Monitor


Wp-Monitor 是面向 WarpParse 数据链路的统一观察入口，用于查看链路是否正常处理数据、MISS 是否异常、下游输出是否稳定。

## 能看什么

- 全链路总览：统一查看 Source、Parse、Sink、MISS 的运行状态。
- 时间窗口观察：按时间范围查看实时或历史链路表现。
- MISS 数据观察：查看未命中规则的数据，并在需要时导出分析。
- 趋势变化：辅助判断波动是瞬时抖动还是持续异常。

适用场景：

- 日常巡检
- 问题排查
- 故障复盘


![Wp-Monitor](./monitor-1.jpg)

## 使用前提

需要先准备以下组件：

- VictoriaMetrics：存储和查询指标数据
- VictoriaLogs：存储和查询 MISS 数据
- WarpParse：被监控的数据处理链路

如果 WarpParse 链路尚未部署，Wp-Monitor 无法使用。

## 接入步骤

### 1. docker部署  monitor

```bash
curl -sSf https://get.warpparse.ai/inst-x.sh | bash -s -- monitor-docker alpha
```
该命令会在当前目录生成 `wp-monitor` 目录。进入该目录后，运行 `./start.sh alpha` 可启动 alpha 环境。目录结构如下：
```bash
wp-monitor
├── example                     # wparse示例
├── README.md
├── docker-compose-alpha.yml    # alpha版本配置
├── docker-compose-beta.yml     # beta版本配置
├── docker-compose-main.yml     # main版本配置
├── start.sh                    # 启动脚本
└── wp-monitor                  # monitor配置
    └── config
        └── app.toml
```

### 2. 在 WarpParse 中配置 connector

如果已有对应 connector，可跳过。[连接器教程](../05-connectors/index.md)

#### VictoriaMetrics connector

```toml
[[connectors]]
id = "victoriametrics_sink"
type = "victoriametrics"
allow_override = ["endpoint", "api_path", "flush_secs", "timeout_secs"]
[connectors.params]
endpoint = "http://victoria-metrics:8428"
api_path = "/api/v1/import/prometheus"
flush_secs = 1
timeout_secs = 3
```

#### VictoriaLogs connector

```toml
[[connectors]]
id = "victorialogs_sink"
type = "victorialogs"
allow_override = ["endpoint", "api_path", "timestamp_field", "timeout_secs", "tags"]
[connectors.params]
endpoint = "http://127.0.0.1:9428"
api_path = "/insert/jsonline"
timeout_secs = 60
```

### 3. 在 sink_group 中接入监控与 MISS 输出

#### `topology/sinks/infra.d/monitor.toml`

```toml
version = "2.0"

[sink_group]
name = "monitor"
batch_timeout_ms = 300

[[sink_group.sinks]]
name = "metrics_vmetrics_sink"
connect = "victoriametrics_sink"
[sink_group.sinks.params]
endpoint = "http://localhost:18429"
api_path = "/api/v1/import/prometheus"
```

#### `topology/sinks/infra.d/miss.toml`

```toml
version = "2.0"

[sink_group]
name = "miss"
batch_size = 1
batch_timeout_ms = 300

[[sink_group.sinks]]
name = "victorialogs_output"
connect = "victorialogs_sink"
[sink_group.sinks.params]
endpoint = "http://localhost:19429"
api_path = "/insert/jsonline?_msg_field=content,log"
tags = ["wp_stage:miss"]
```

注意：

- `tags` 必须包含 `wp_stage:miss`
- 否则 Wp-Monitor 无法查询到 MISS 数据

### 4. 启动 WarpParse示例
```bash
cd wp-monitor/example
wparse daemon --stat 1
# 开一个新终端，执行
cd wp-monitor/example
./wpgen-keep-running.sh
```
`--stat 1` 把统计周期设为 1 秒（未指定时仍用配置里的默认周期，常见为 60 秒），便于 Wp-Monitor 更快看到链路变化。若还要在控制台打印统计，另加 `-p` / `--print_stat`。



## 最小排查路径

建议按以下顺序查看：

1. 先确定问题时间窗口
2. 查看链路总览是否存在明显波动
3. 查看 MISS 是否异常增加
4. 查看下游输出是否有损耗或波动

如果只是想快速判断链路是否正常，通常先看时间窗口内的总览和 MISS 即可。



## 效果展示：

### 来源统计数据
![](./monitor-source.jpg)


### 解析统计数据
![](./monitor-parse.jpg)


### 输出统计数据
![](./monitor-sink.jpg)
