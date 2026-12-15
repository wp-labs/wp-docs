# File Arrow Sink

Arrow file output is implemented by a `file` sink. The built-in connector id is `file_arrow_sink`; choose the Arrow encoding with the `format` / `data_format` parameters.

## Connector Definition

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

`data_format` supports:

- `arrow_ipc`: default; continuously write an Arrow IPC Stream; `sync = true` improves incremental flush.
- `arrow_framed`: buffer Record batches in memory and, on sink stop, write one `[4B tag length][tag][Arrow IPC]` frame. If the process crashes before stop, buffered data is not flushed.

`tag` applies only to `arrow_framed`. Schema is inferred from the first Record and is not declared via `fields`. Arrow mode does not support `max_size`, `max_rolls`, or `roll_compress` file-roll parameters.

Source: `wp-core-connectors 0.13.0` (`src/builtin.rs`, `src/sinks/file_factory.rs`, `src/sinks/file.rs`).
