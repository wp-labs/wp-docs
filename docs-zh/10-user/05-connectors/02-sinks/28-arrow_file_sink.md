# File Arrow Sink

Arrow 文件输出由 `file` 类型的 Sink 实现。内置连接器 ID 是 `file_arrow_sink`，通过 `format` 参数选择 Arrow 编码格式。

## 连接器定义

```toml
[[connectors]]
id = "file_arrow_sink"
type = "file"
allow_override = ["base", "file", "sync", "protocol", "data_format", "tag"]

[connectors.params]
base = "./data/out_dat"
file = "default.arrow"
sync = false
protocol = "arrow"
data_format = "arrow_ipc"
```

```toml
version = "2.0"

[sink_group]
name = "/sink/arrow_file"
oml = ["logs"]

[[sink_group.sinks]]
name = "arrow_file"
connect = "file_arrow_sink"
```

`data_format` 支持两种格式：

- `arrow_ipc`：默认值，持续写入 Arrow IPC Stream；设置 `sync = true` 可提升增量落盘能力。
- `arrow_framed`：把 Record 批次缓存在内存中，停止 Sink 时写入一个 `[4B tag 长度][tag][Arrow IPC]` 帧。进程在停止前崩溃时，缓存的数据不会落盘。

`tag` 仅用于 `arrow_framed`。Schema 从首条 Record 推断，不通过 `fields` 参数声明。Arrow 模式不支持 `max_size`、`max_rolls`、`roll_compress` 文件滚动参数。

依据：`wp-core-connectors 0.13.0` 的 `src/builtin.rs`、`src/sinks/file_factory.rs` 与 `src/sinks/file.rs`。
